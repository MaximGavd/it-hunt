<?php

namespace Tests\Feature;

use App\Http\Middleware\HandleInertiaRequests;
use App\Jobs\GenerateVacancyEmbedding;
use App\Models\ContentTranslation;
use App\Models\Vacancy;
use App\Services\Translation\NullTranslationProvider;
use App\Services\Translation\TranslationProvider;
use Illuminate\Cache\RateLimiter;
use Illuminate\Contracts\Cache\Repository as CacheRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Mockery;
use RuntimeException;
use Tests\Concerns\BuildsHiringScenario;
use Tests\Support\FakeTranslationProvider;
use Tests\TestCase;

/**
 * Spec 005 T026/T027: the vacancy page and the search results deliver cached
 * translations with the page and resolve the rest in a deferred follow-up
 * request (FR-420, FR-422, FR-427, FR-432, SC-403/404/405,
 * contracts/content-translation.md). The provider is a fake in the container.
 */
class ContentTranslationPagesTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private FakeTranslationProvider $provider;

    protected function setUp(): void
    {
        parent::setUp();

        config(['translation.driver' => 'fake', 'translation.glossary' => []]);
        $this->provider = new FakeTranslationProvider('ro');
        $this->app->instance(TranslationProvider::class, $this->provider);
    }

    private function romanianVacancy(array $attributes = []): Vacancy
    {
        return $this->makeVacancy($this->makeCompany(), $attributes + [
            'slug' => 'dezvoltator-react-senior',
            'title' => 'Dezvoltator React Senior',
            'description' => 'Cautam un dezvoltator cu experienta.',
        ]);
    }

    /** The page's `deferredProps` map (group => prop names); null when nothing is deferred. */
    private function deferredProps(TestResponse $response): ?array
    {
        return json_decode(json_encode($response->viewData('page')), true)['deferredProps'] ?? null;
    }

    /** The follow-up request Inertia sends for a deferred prop. */
    private function deferred(string $url, string $component, string $language = 'en'): TestResponse
    {
        $version = app(HandleInertiaRequests::class)->version(request());

        return $this->withSession(['language' => $language])->get($url, array_filter([
            'X-Inertia' => 'true',
            'X-Inertia-Version' => $version,
            'X-Inertia-Partial-Component' => $component,
            'X-Inertia-Partial-Data' => 'contentTranslations',
        ]));
    }

    public function test_the_first_view_renders_originals_without_calling_the_provider_and_defers_the_translation(): void
    {
        $this->romanianVacancy();

        $response = $this->get('/jobs/dezvoltator-react-senior');

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('vacancy')
            ->where('vacancy.title', 'Dezvoltator React Senior')
            ->where('vacancy.description', 'Cautam un dezvoltator cu experienta.')
            ->where('translated', ['title' => null, 'description' => null])
            ->missing('contentTranslations')
        );
        $this->assertSame(['default' => ['contentTranslations']], $this->deferredProps($response));
        $this->assertSame(0, $this->provider->callCount(), 'a page request never calls the provider (FR-422)');
        $this->assertSame(0, ContentTranslation::query()->count());
    }

    public function test_the_deferred_request_translates_stores_and_the_reload_needs_no_provider_call(): void
    {
        $vacancy = $this->romanianVacancy();

        $payload = $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')
            ->assertOk()
            ->assertJsonPath('props.contentTranslations.locale', 'en')
            ->json('props.contentTranslations');

        $this->assertSame([
            "vacancy:{$vacancy->id}:title" => ['status' => 'translated', 'text' => '[en] Dezvoltator React Senior', 'source_locale' => 'ro'],
            "vacancy:{$vacancy->id}:description" => ['status' => 'translated', 'text' => '[en] Cautam un dezvoltator cu experienta.', 'source_locale' => 'ro'],
        ], $payload['items']);
        $this->assertSame(1, $this->provider->callCount());

        // Reload: cache hits ride along with the page, nothing is deferred.
        $reload = $this->get('/jobs/dezvoltator-react-senior');
        $reload->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('vacancy.title', 'Dezvoltator React Senior')
            ->where('translated.title.status', 'translated')
            ->where('translated.title.text', '[en] Dezvoltator React Senior')
            ->where('translated.title.source_locale', 'ro')
            ->where('translated.description.text', '[en] Cautam un dezvoltator cu experienta.')
            ->missing('contentTranslations')
        );
        $this->assertNull($this->deferredProps($reload));
        $this->assertSame(1, $this->provider->callCount(), 'repeat views make 0 provider calls (SC-403)');
    }

    public function test_an_edited_description_is_never_shown_stale(): void
    {
        $vacancy = $this->romanianVacancy();
        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy');

        $vacancy->update(['description' => 'Descriere noua.']);

        $response = $this->get('/jobs/dezvoltator-react-senior');
        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('vacancy.description', 'Descriere noua.')
            ->where('translated.title.status', 'translated')
            ->where('translated.description', null)
        );
        $this->assertSame(['default' => ['contentTranslations']], $this->deferredProps($response));

        $payload = $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')->json('props.contentTranslations.items');
        // Every field of the page is delivered (the title may have been cached since first paint); only the stale one is re-sent.
        $this->assertEqualsCanonicalizing(['vacancy:'.$vacancy->id.':title', 'vacancy:'.$vacancy->id.':description'], array_keys($payload));
        $this->assertSame('[en] Dezvoltator React Senior', $payload['vacancy:'.$vacancy->id.':title']['text']);
        $this->assertSame('[en] Descriere noua.', $payload['vacancy:'.$vacancy->id.':description']['text']);
        $this->assertSame(2, $this->provider->callCount());
        $this->assertSame(['Descriere noua.'], $this->provider->calls[1]['texts']);
    }

    public function test_content_in_the_active_language_is_remembered_as_same_language(): void
    {
        $this->provider->sourceLocale = 'en';
        $vacancy = $this->romanianVacancy(['title' => 'Senior Developer', 'description' => 'Build things.']);

        $items = $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')->json('props.contentTranslations.items');
        $this->assertSame(['status' => 'same_language', 'text' => null, 'source_locale' => 'en'], $items["vacancy:{$vacancy->id}:title"]);

        $this->get('/jobs/dezvoltator-react-senior')->assertInertia(fn (Assert $page) => $page
            ->where('translated.title.status', 'same_language')
            ->where('translated.description.status', 'same_language')
            ->missing('contentTranslations')
        );
        $this->assertSame(1, $this->provider->callCount());
    }

    public function test_translations_follow_the_active_language(): void
    {
        $this->romanianVacancy();
        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy', 'en');

        // Russian has no cached row yet: deferred again, labeled for ru.
        $response = $this->withSession(['language' => 'ru'])->get('/jobs/dezvoltator-react-senior');
        $response->assertInertia(fn (Assert $page) => $page->where('locale', 'ru')->where('translated.title', null));

        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy', 'ru')
            ->assertJsonPath('props.contentTranslations.locale', 'ru');
        $this->assertSame('ru', $this->provider->calls[1]['target']);
    }

    public function test_with_no_provider_configured_the_vacancy_page_shows_originals_and_defers_nothing(): void
    {
        $this->app->instance(TranslationProvider::class, new NullTranslationProvider);
        config(['translation.driver' => 'null', 'translation.per_client_per_minute' => 0, 'translation.daily_char_budget' => 0]);
        $this->romanianVacancy();

        $response = $this->get('/jobs/dezvoltator-react-senior');

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('vacancy')
            ->where('vacancy.title', 'Dezvoltator React Senior')
            ->where('vacancy.description', 'Cautam un dezvoltator cu experienta.')
            ->where('translated', ['title' => null, 'description' => null])
            ->missing('contentTranslations')
        );
        $this->assertNull($this->deferredProps($response), 'dormant: no deferred request is announced');
        $this->assertSame(0, ContentTranslation::query()->count());
        $this->assertSame(0, $this->provider->callCount());
    }

    public function test_a_dormant_translator_still_serves_a_valid_cached_row_and_defers_only_nothing(): void
    {
        $vacancy = $this->romanianVacancy();
        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')->assertOk();
        $this->assertSame(2, ContentTranslation::query()->count());

        // The driver is turned off after rows were cached.
        $this->app->instance(TranslationProvider::class, new NullTranslationProvider);
        config(['translation.driver' => 'null']);
        $vacancy->update(['description' => 'Descriere noua.']);

        $response = $this->get('/jobs/dezvoltator-react-senior');

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('translated.title.status', 'translated')
            ->where('translated.title.text', '[en] Dezvoltator React Senior')
            ->where('translated.description', null)
            ->missing('contentTranslations')
        );
        $this->assertNull($this->deferredProps($response), 'the stale description is shown quietly, not deferred');
    }

    public function test_a_configured_provider_over_budget_or_over_the_size_limit_still_resolves_unavailable(): void
    {
        config(['translation.daily_char_budget' => 0]);
        $vacancy = $this->romanianVacancy();

        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')
            ->assertOk()
            ->assertJsonPath('props.contentTranslations.items', [
                "vacancy:{$vacancy->id}:title" => ['status' => 'unavailable', 'text' => null, 'source_locale' => null],
                "vacancy:{$vacancy->id}:description" => ['status' => 'unavailable', 'text' => null, 'source_locale' => null],
            ]);

        config(['translation.daily_char_budget' => 200000, 'translation.max_chars' => 5]);
        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')
            ->assertJsonPath("props.contentTranslations.items.vacancy:{$vacancy->id}:title.status", 'unavailable');

        $this->assertSame(0, $this->provider->callCount());
        $this->assertSame(0, ContentTranslation::query()->count());
    }

    public function test_a_failing_provider_never_breaks_the_page_or_its_follow_up(): void
    {
        $this->provider->failWith('timeout');
        $this->romanianVacancy();

        $response = $this->get('/jobs/dezvoltator-react-senior');
        $response->assertOk();
        $this->assertSame(['default' => ['contentTranslations']], $this->deferredProps($response), 'a configured provider still announces the follow-up');
        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')
            ->assertOk()
            ->assertJsonPath('props.contentTranslations.items.vacancy:1:title.status', 'unavailable');
    }

    public function test_a_follow_up_that_finds_everything_already_cached_still_delivers_the_prop(): void
    {
        $vacancy = $this->romanianVacancy();

        $first = $this->get('/jobs/dezvoltator-react-senior');
        $this->assertSame(['default' => ['contentTranslations']], $this->deferredProps($first));

        // Another visitor's follow-up caches both fields between this page's first paint and its own follow-up.
        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')->assertOk();
        $this->assertSame(1, $this->provider->callCount());

        $payload = $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')
            ->assertOk()
            ->assertJsonPath('props.contentTranslations.locale', 'en')
            ->json('props.contentTranslations');

        $this->assertSame([
            "vacancy:{$vacancy->id}:title" => ['status' => 'translated', 'text' => '[en] Dezvoltator React Senior', 'source_locale' => 'ro'],
            "vacancy:{$vacancy->id}:description" => ['status' => 'translated', 'text' => '[en] Cautam un dezvoltator cu experienta.', 'source_locale' => 'ro'],
        ], $payload['items']);
        $this->assertSame(1, $this->provider->callCount(), 'resolved from the cache, no provider call');

        // A plain page view (not the follow-up) with everything cached still announces nothing.
        $reload = $this->get('/jobs/dezvoltator-react-senior');
        $this->assertNull($this->deferredProps($reload));
    }

    public function test_a_search_follow_up_that_finds_everything_already_cached_still_delivers_the_prop(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), ['slug' => 'a', 'title' => 'Dezvoltator Backend']);
        $this->assertSame(['default' => ['contentTranslations']], $this->deferredProps($this->get('/jobs')));
        $this->deferred('/jobs', 'search')->assertOk();

        $this->deferred('/jobs', 'search')
            ->assertOk()
            ->assertJsonPath("props.contentTranslations.items.vacancy:{$vacancy->id}:title.text", '[en] Dezvoltator Backend');
        $this->assertSame(1, $this->provider->callCount());
    }

    public function test_a_same_language_hit_found_by_the_follow_up_is_delivered_too(): void
    {
        $vacancy = $this->romanianVacancy();
        $this->provider->sourceLocale = 'en';
        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')->assertOk();

        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')
            ->assertOk()
            ->assertJsonPath("props.contentTranslations.items.vacancy:{$vacancy->id}:title", ['status' => 'same_language', 'text' => null, 'source_locale' => 'en']);
    }

    /** A cache store whose every call fails, like a locked SQLite `cache` table (spec 005 Finding 14). */
    private function breakTheCacheStore(): void
    {
        $cache = Mockery::mock(CacheRepository::class);
        foreach (['add', 'increment', 'decrement', 'get', 'put', 'has', 'forget'] as $method) {
            $cache->shouldReceive($method)->andThrow(new RuntimeException('SQLSTATE[HY000]: database is locked'));
        }
        $this->app->instance(CacheRepository::class, $cache);
    }

    public function test_a_failing_cache_store_never_turns_the_vacancy_follow_up_into_a_server_error(): void
    {
        $vacancy = $this->romanianVacancy();
        $this->breakTheCacheStore();

        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')
            ->assertOk()
            ->assertJsonPath('props.contentTranslations.items', [
                "vacancy:{$vacancy->id}:title" => ['status' => 'unavailable', 'text' => null, 'source_locale' => null],
                "vacancy:{$vacancy->id}:description" => ['status' => 'unavailable', 'text' => null, 'source_locale' => null],
            ]);
        $this->assertSame(0, $this->provider->callCount());
    }

    public function test_a_failing_limiter_never_turns_the_search_follow_up_into_a_server_error(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), ['slug' => 'a', 'title' => 'Dezvoltator Backend']);
        $this->app->instance(RateLimiter::class, new class(cache()->store()) extends RateLimiter
        {
            public function tooManyAttempts($key, $maxAttempts)
            {
                throw new RuntimeException('limiter store down');
            }
        });

        $this->deferred('/jobs', 'search')
            ->assertOk()
            ->assertJsonPath("props.contentTranslations.items.vacancy:{$vacancy->id}:title.status", 'unavailable');
    }

    public function test_a_failing_translation_table_never_breaks_the_page_or_its_follow_up(): void
    {
        $vacancy = $this->romanianVacancy();
        \Illuminate\Support\Facades\Schema::drop('content_translations');

        $page = $this->get('/jobs/dezvoltator-react-senior');
        $page->assertOk()->assertInertia(fn (Assert $p) => $p->where('translated', ['title' => null, 'description' => null]));
        $this->assertSame(['default' => ['contentTranslations']], $this->deferredProps($page));

        $this->deferred('/jobs/dezvoltator-react-senior', 'vacancy')
            ->assertOk()
            ->assertJsonPath("props.contentTranslations.items.vacancy:{$vacancy->id}:title.status", 'unavailable');
    }

    public function test_closed_vacancies_and_hidden_statuses_keep_their_behaviour(): void
    {
        $this->romanianVacancy(['status' => 'closed']);
        $this->makeVacancy($this->makeCompany(), ['slug' => 'secret', 'status' => 'draft', 'published_at' => null]);

        $this->get('/jobs/dezvoltator-react-senior')->assertOk()->assertInertia(fn (Assert $page) => $page->where('vacancy.status', 'closed'));
        $this->get('/jobs/secret')->assertNotFound();
    }

    public function test_search_cards_carry_cached_title_hits_and_one_batched_deferred_prop_for_the_rest(): void
    {
        $company = $this->makeCompany();
        $first = $this->makeVacancy($company, ['slug' => 'a', 'title' => 'Dezvoltator Backend', 'published_at' => now()->subDay()]);
        $second = $this->makeVacancy($company, ['slug' => 'b', 'title' => 'Inginer DevOps', 'published_at' => now()]);

        $response = $this->get('/jobs');
        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->has('results', 2)
            ->where('results.0.title', 'Inginer DevOps')
            ->where('results.0.translated', ['title' => null])
            ->where('results.1.translated', ['title' => null])
            ->missing('contentTranslations')
        );
        $this->assertSame(['default' => ['contentTranslations']], $this->deferredProps($response));
        $this->assertSame(0, $this->provider->callCount());

        $items = $this->deferred('/jobs', 'search')->assertOk()->json('props.contentTranslations.items');
        $this->assertSame(["vacancy:{$second->id}:title", "vacancy:{$first->id}:title"], array_keys($items));
        $this->assertSame(1, $this->provider->callCount(), 'all uncached titles go in one batched provider call');
        $this->assertSame(['Inginer DevOps', 'Dezvoltator Backend'], $this->provider->calls[0]['texts']);

        $reload = $this->get('/jobs');
        $reload->assertInertia(fn (Assert $page) => $page
            ->where('results.0.title', 'Inginer DevOps')
            ->where('results.0.translated.title.text', '[en] Inginer DevOps')
            ->where('results.1.translated.title.text', '[en] Dezvoltator Backend')
            ->missing('contentTranslations')
        );
        $this->assertNull($this->deferredProps($reload));
        $this->assertSame(1, $this->provider->callCount());
    }

    public function test_a_search_page_only_defers_the_titles_still_missing(): void
    {
        $company = $this->makeCompany();
        $first = $this->makeVacancy($company, ['slug' => 'a', 'title' => 'Dezvoltator Backend', 'published_at' => now()->subDay()]);
        $this->deferred('/jobs', 'search');
        $fresh = $this->makeVacancy($company, ['slug' => 'b', 'title' => 'Inginer DevOps', 'published_at' => now()]);

        $items = $this->deferred('/jobs', 'search')->json('props.contentTranslations.items');

        // The follow-up carries every title of the page (a hit may have been cached since first paint),
        // but only the missing one costs a provider call.
        $this->assertEqualsCanonicalizing(["vacancy:{$fresh->id}:title", "vacancy:{$first->id}:title"], array_keys($items));
        $this->assertSame(2, $this->provider->callCount(), 'the cached title is not sent to the provider again');
        $this->assertSame(['Inginer DevOps'], $this->provider->calls[1]['texts']);
    }

    public function test_search_matching_and_order_ignore_translations(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['slug' => 'a', 'title' => 'Dezvoltator Backend', 'description' => 'Server side.', 'required_skills' => [], 'technologies' => []]);
        $this->deferred('/jobs', 'search');
        $this->assertSame('[en] Dezvoltator Backend', ContentTranslation::query()->sole()->text);

        // The stored English text is not searchable (FR-427).
        $this->get('/jobs?q=Backend')->assertInertia(fn (Assert $page) => $page->where('meta.total', 1));
        $this->get('/jobs?q=%5Ben%5D')->assertInertia(fn (Assert $page) => $page->where('meta.total', 0));
    }

    public function test_search_with_no_provider_configured_defers_nothing_and_serves_cached_titles(): void
    {
        $company = $this->makeCompany();
        $cached = $this->makeVacancy($company, ['slug' => 'a', 'title' => 'Dezvoltator Backend', 'published_at' => now()->subDay()]);
        $this->deferred('/jobs', 'search')->assertOk();
        $fresh = $this->makeVacancy($company, ['slug' => 'b', 'title' => 'Inginer DevOps', 'published_at' => now()]);

        $this->app->instance(TranslationProvider::class, new NullTranslationProvider);
        config(['translation.driver' => 'null']);

        $response = $this->get('/jobs');
        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('results.0.title', 'Inginer DevOps')
            ->where('results.0.translated', ['title' => null])
            ->where('results.1.translated.title.text', '[en] Dezvoltator Backend')
            ->missing('contentTranslations')
        );
        $this->assertNull($this->deferredProps($response));
        $this->assertSame(1, $this->provider->callCount());
        $this->assertNull(ContentTranslation::query()->where('translatable_id', $fresh->id)->first());
    }

    public function test_search_works_with_the_null_driver_and_an_empty_result_set(): void
    {
        $this->app->instance(TranslationProvider::class, new NullTranslationProvider);

        $response = $this->get('/jobs?q=nothing-matches');
        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('meta.total', 0)
            ->missing('contentTranslations')
        );

        $this->makeVacancy($this->makeCompany(), ['title' => 'Dezvoltator']);
        $page = $this->get('/jobs');
        $page->assertOk()->assertInertia(fn (Assert $p) => $p->missing('contentTranslations'));
        $this->assertNull($this->deferredProps($page));
    }

    public function test_search_with_a_failing_configured_provider_defers_and_resolves_unavailable(): void
    {
        $this->provider->failWith('timeout');
        $this->makeVacancy($this->makeCompany(), ['title' => 'Dezvoltator']);

        $response = $this->get('/jobs');
        $this->assertSame(['default' => ['contentTranslations']], $this->deferredProps($response));
        $this->deferred('/jobs', 'search')->assertOk()->assertJsonPath('props.contentTranslations.items.vacancy:1:title.status', 'unavailable');
    }

    public function test_hr_editors_always_receive_originals_and_no_translation_props(): void
    {
        Queue::fake();
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, ['title' => 'Dezvoltator React', 'description' => 'Descriere originala.']);
        $hr = $this->makeHr($company);
        $this->deferred("/jobs/{$vacancy->slug}", 'vacancy');
        $this->assertSame(2, ContentTranslation::query()->count());

        $this->actingAs($hr)->withSession(['language' => 'en'])->get("/employer/vacancies/{$vacancy->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('employer/vacancies/form')
                ->where('vacancy.title', 'Dezvoltator React')
                ->where('vacancy.description', 'Descriere originala.')
                ->missing('translated')
                ->missing('contentTranslations')
            );

        $this->actingAs($hr)->get('/employer/vacancies')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('vacancies.0.title', 'Dezvoltator React')
            ->missing('translated')
            ->missing('contentTranslations')
        );

        // Saving never writes a translation back to the vacancy.
        $this->actingAs($hr)->put("/employer/vacancies/{$vacancy->id}", [
            'title' => 'Dezvoltator React', 'description' => 'Descriere originala.',
        ]);
        $this->assertSame('Descriere originala.', $vacancy->fresh()->description);
        $this->assertSame('Dezvoltator React', $vacancy->fresh()->title);
        Queue::assertPushed(GenerateVacancyEmbedding::class);
    }
}

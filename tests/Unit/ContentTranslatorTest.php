<?php

namespace Tests\Unit;

use App\Models\CandidateProfile;
use App\Models\ContentTranslation;
use App\Models\Vacancy;
use App\Services\Translation\ContentTranslator;
use App\Services\Translation\NullTranslationProvider;
use App\Services\Translation\TranslatableField;
use App\Services\Translation\TranslationProvider;
use Illuminate\Cache\RateLimiter;
use Illuminate\Contracts\Cache\Repository as CacheRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use InvalidArgumentException;
use Mockery;
use RuntimeException;
use Tests\Concerns\BuildsHiringScenario;
use Tests\Support\FakeTranslationProvider;
use Tests\TestCase;

/**
 * Spec 005 T023: ContentTranslator cache lookup, staleness, same-language
 * memory, fallback and limits (FR-423–425, FR-430–433, SC-404/405). The
 * provider is always a fake bound in the container; no network.
 */
class ContentTranslatorTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private FakeTranslationProvider $provider;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'translation.driver' => 'fake',
            'translation.max_chars' => 20000,
            'translation.per_client_per_minute' => 30,
            'translation.daily_char_budget' => 200000,
            'translation.glossary' => ['React'],
        ]);

        $this->provider = new FakeTranslationProvider('ro');
        $this->app->instance(TranslationProvider::class, $this->provider);
    }

    private function translator(): ContentTranslator
    {
        return app(ContentTranslator::class);
    }

    private function vacancy(array $attributes = []): Vacancy
    {
        return $this->makeVacancy($this->makeCompany(), $attributes + [
            'title' => 'Dezvoltator Senior',
            'description' => "Cautam un dezvoltator.\n\nContact: hr@acme.md",
        ]);
    }

    /** @return list<TranslatableField> */
    private function fields(Vacancy $vacancy, string ...$names): array
    {
        return array_map(fn (string $name) => TranslatableField::for($vacancy, $name), $names ?: ['title', 'description']);
    }

    public function test_a_miss_is_translated_stored_and_then_served_from_the_cache(): void
    {
        $vacancy = $this->vacancy();
        $fields = $this->fields($vacancy, 'title');

        $this->assertSame(['vacancy:'.$vacancy->id.':title' => null], $this->translator()->lookup($fields, 'en'));

        $payload = $this->translator()->translateMissing($fields, 'en', 'client-1');

        $this->assertSame('en', $payload['locale']);
        $this->assertSame(
            ['status' => 'translated', 'text' => '[en] Dezvoltator Senior', 'source_locale' => 'ro'],
            $payload['items']['vacancy:'.$vacancy->id.':title'],
        );
        $this->assertSame(1, $this->provider->callCount());

        $row = ContentTranslation::query()->sole();
        $this->assertSame('vacancy', $row->translatable_type);
        $this->assertSame(hash('sha256', 'Dezvoltator Senior'), $row->source_hash);
        $this->assertSame('ro', $row->source_locale);

        $hits = $this->translator()->lookup($fields, 'en');
        $this->assertSame('translated', $hits['vacancy:'.$vacancy->id.':title']['status']);
        $this->assertSame('[en] Dezvoltator Senior', $hits['vacancy:'.$vacancy->id.':title']['text']);

        // A repeat deferred request serves the hit without another provider call.
        $this->translator()->translateMissing($fields, 'en', 'client-1');
        $this->assertSame(1, $this->provider->callCount());
    }

    public function test_translations_are_cached_per_language(): void
    {
        $vacancy = $this->vacancy();
        $fields = $this->fields($vacancy, 'title');

        $this->translator()->translateMissing($fields, 'en', 'c');

        $this->assertNull($this->translator()->lookup($fields, 'ru')['vacancy:'.$vacancy->id.':title']);
    }

    public function test_an_edit_makes_the_cached_translation_stale_and_it_is_overwritten_in_place(): void
    {
        $vacancy = $this->vacancy();
        $fields = $this->fields($vacancy, 'description');
        $key = 'vacancy:'.$vacancy->id.':description';

        $this->translator()->translateMissing($fields, 'en', 'c');
        $oldHash = ContentTranslation::query()->sole()->source_hash;

        $vacancy->update(['description' => 'Descriere noua, complet diferita.']);
        $fresh = $this->fields($vacancy->fresh(), 'description');

        // Stale: never served (FR-423, SC-404).
        $this->assertNull($this->translator()->lookup($fresh, 'en')[$key]);

        $payload = $this->translator()->translateMissing($fresh, 'en', 'c');

        $this->assertSame('[en] Descriere noua, complet diferita.', $payload['items'][$key]['text']);
        $row = ContentTranslation::query()->sole();
        $this->assertNotSame($oldHash, $row->source_hash);
        $this->assertSame(hash('sha256', 'Descriere noua, complet diferita.'), $row->source_hash);
        $this->assertSame(2, $this->provider->callCount());
    }

    public function test_a_same_language_answer_is_remembered_and_costs_no_further_calls(): void
    {
        $this->provider->sourceLocale = 'en';
        $vacancy = $this->vacancy(['title' => 'Senior Developer']);
        $fields = $this->fields($vacancy, 'title');
        $key = 'vacancy:'.$vacancy->id.':title';

        $payload = $this->translator()->translateMissing($fields, 'en', 'c');

        $this->assertSame(['status' => 'same_language', 'text' => null, 'source_locale' => 'en'], $payload['items'][$key]);
        $this->assertNull(ContentTranslation::query()->sole()->text);
        $this->assertSame(1, $this->provider->callCount());

        $this->assertSame('same_language', $this->translator()->lookup($fields, 'en')[$key]['status']);

        $again = $this->translator()->translateMissing($fields, 'en', 'c');
        $this->assertSame('same_language', $again['items'][$key]['status']);
        $this->assertSame(1, $this->provider->callCount(), 'same-language rows suppress provider calls (FR-424)');
    }

    public function test_it_is_dormant_exactly_when_the_null_provider_is_bound(): void
    {
        $this->assertFalse($this->translator()->isDormant());

        $this->app->instance(TranslationProvider::class, new NullTranslationProvider);
        $this->assertTrue($this->translator()->isDormant());
    }

    public function test_a_direct_call_on_a_dormant_translator_resolves_unavailable_without_calling_or_consuming_anything(): void
    {
        config(['translation.per_client_per_minute' => 1, 'translation.daily_char_budget' => 100]);
        $this->app->instance(TranslationProvider::class, new NullTranslationProvider);

        $vacancy = $this->vacancy(['title' => 'Dezvoltator']);
        $fields = $this->fields($vacancy, 'title');
        $key = 'vacancy:'.$vacancy->id.':title';

        $payload = $this->translator()->translateMissing($fields, 'en', 'c');

        $this->assertSame(['status' => 'unavailable', 'text' => null, 'source_locale' => null], $payload['items'][$key]);
        $this->assertSame(0, ContentTranslation::query()->count());

        // Neither the 1-per-minute limiter nor the 100-char budget was used up.
        $this->app->instance(TranslationProvider::class, $this->provider);
        $this->assertSame('translated', $this->translator()->translateMissing($fields, 'en', 'c')['items'][$key]['status']);
    }

    public function test_a_provider_failure_or_timeout_is_unavailable_and_stores_nothing(): void
    {
        $vacancy = $this->vacancy();
        $fields = $this->fields($vacancy, 'title');
        $key = 'vacancy:'.$vacancy->id.':title';

        $this->provider->failWith('timeout after 8s');
        $this->assertSame('unavailable', $this->translator()->translateMissing($fields, 'en', 'c')['items'][$key]['status']);

        // An unexpected exception from a driver is contained too (NFR-403).
        $this->provider->throws = new RuntimeException('boom');
        $this->assertSame('unavailable', $this->translator()->translateMissing($fields, 'en', 'c')['items'][$key]['status']);

        $this->assertSame(0, ContentTranslation::query()->count());

        // And the next request tries again.
        $this->provider->throws = null;
        $this->assertSame('translated', $this->translator()->translateMissing($fields, 'en', 'c')['items'][$key]['status']);
    }

    public function test_a_malformed_provider_answer_is_unavailable(): void
    {
        $vacancy = $this->vacancy();
        $fields = $this->fields($vacancy, 'title', 'description');

        $short = new class implements TranslationProvider
        {
            public function translate(array $texts, string $targetLocale): array
            {
                return [['text' => 'only one', 'source_locale' => 'ro']];
            }
        };
        $this->app->instance(TranslationProvider::class, $short);

        $payload = $this->translator()->translateMissing($fields, 'en', 'c');

        $this->assertSame(['unavailable', 'unavailable'], array_column($payload['items'], 'status'));
        $this->assertSame(0, ContentTranslation::query()->count());
    }

    public function test_text_over_the_size_limit_is_never_sent(): void
    {
        config(['translation.max_chars' => 40]);
        $vacancy = $this->vacancy(['title' => 'Short title', 'description' => str_repeat('Descriere lunga. ', 5)]);

        $payload = $this->translator()->translateMissing($this->fields($vacancy), 'en', 'c');

        $this->assertSame('translated', $payload['items']['vacancy:'.$vacancy->id.':title']['status']);
        $this->assertSame('unavailable', $payload['items']['vacancy:'.$vacancy->id.':description']['status']);
        $this->assertSame(['Short title'], $this->provider->sentTexts());
        $this->assertSame(1, ContentTranslation::query()->count());
    }

    public function test_the_per_client_limit_applies_per_client_and_per_field(): void
    {
        config(['translation.per_client_per_minute' => 2]);
        $vacancy = $this->vacancy(['title' => 'Titlu', 'description' => 'Descriere']);
        $other = $this->vacancy(['title' => 'Alt titlu', 'description' => 'Alta descriere']);
        $fields = [...$this->fields($vacancy), ...$this->fields($other, 'title')];

        $payload = $this->translator()->translateMissing($fields, 'en', 'client-a');

        $this->assertSame(['translated', 'translated', 'unavailable'], array_column($payload['items'], 'status'));
        $this->assertSame(['Titlu', 'Descriere'], $this->provider->sentTexts());

        // Same client, same minute: nothing more is sent.
        $retry = $this->translator()->translateMissing($this->fields($other, 'title'), 'en', 'client-a');
        $this->assertSame('unavailable', array_values($retry['items'])[0]['status']);

        // Another client has its own allowance.
        $fresh = $this->translator()->translateMissing($this->fields($other, 'title'), 'en', 'client-b');
        $this->assertSame('translated', array_values($fresh['items'])[0]['status']);

        // The allowance returns after the minute.
        $this->travel(61)->seconds();
        $later = $this->translator()->translateMissing($this->fields($other, 'description'), 'en', 'client-a');
        $this->assertSame('translated', array_values($later['items'])[0]['status']);
    }

    public function test_the_daily_character_budget_caps_provider_calls_until_the_next_day(): void
    {
        config(['translation.daily_char_budget' => 30]);
        $first = $this->vacancy(['title' => str_repeat('a', 20)]);
        $second = $this->vacancy(['title' => str_repeat('b', 20)]);
        $fields = [...$this->fields($first, 'title'), ...$this->fields($second, 'title')];

        $payload = $this->translator()->translateMissing($fields, 'en', 'c');

        $this->assertSame(['translated', 'unavailable'], array_column($payload['items'], 'status'));
        $this->assertSame([str_repeat('a', 20)], $this->provider->sentTexts());

        // A rejected field gave its characters back, so a short one still fits.
        $short = $this->vacancy(['title' => 'tiny']);
        $this->assertSame(
            'translated',
            array_values($this->translator()->translateMissing($this->fields($short, 'title'), 'en', 'c')['items'])[0]['status'],
        );

        $this->travel(1)->day();
        $next = $this->translator()->translateMissing($this->fields($second, 'title'), 'en', 'c');
        $this->assertSame('translated', array_values($next['items'])[0]['status']);
    }

    public function test_masked_tokens_must_survive_or_nothing_is_stored(): void
    {
        $vacancy = $this->vacancy(['description' => 'Write to hr@acme.md or call +373 69 123 456.']);
        $fields = $this->fields($vacancy, 'description');
        $key = 'vacancy:'.$vacancy->id.':description';

        $drop = ['drops a token' => fn (string $t) => str_replace('⟦0⟧', '', $t)];
        $drop['duplicates a token'] = fn (string $t) => $t.' ⟦0⟧';
        $drop['invents a token'] = fn (string $t) => $t.' ⟦9⟧';
        $drop['rewrites a token'] = fn (string $t) => str_replace('⟦1⟧', '+373 00 000 000', $t);

        foreach ($drop as $case => $answer) {
            $this->provider->answer = $answer;
            $payload = $this->translator()->translateMissing($fields, 'en', 'c'.$case);

            $this->assertSame('unavailable', $payload['items'][$key]['status'], $case);
        }

        $this->assertSame(0, ContentTranslation::query()->count());
    }

    public function test_contacts_are_masked_for_the_provider_and_restored_verbatim(): void
    {
        $vacancy = $this->vacancy(['description' => 'Apply: hr@acme.md, +373 69 123 456, https://acme.md/jobs. We use React daily.']);
        $fields = $this->fields($vacancy, 'description');

        $payload = $this->translator()->translateMissing($fields, 'en', 'c');

        $sent = $this->provider->sentTexts()[0];
        foreach (['hr@acme.md', '373', 'acme.md', 'React'] as $leak) {
            $this->assertStringNotContainsString($leak, $sent);
        }

        $text = $payload['items']['vacancy:'.$vacancy->id.':description']['text'];
        $this->assertSame('[en] Apply: hr@acme.md, +373 69 123 456, https://acme.md/jobs. We use React daily.', $text);
        $this->assertSame($text, ContentTranslation::query()->sole()->text);
    }

    public function test_only_allow_listed_models_and_fields_can_be_requested(): void
    {
        $vacancy = $this->vacancy();

        $this->assertSame('vacancy:'.$vacancy->id.':title', TranslatableField::for($vacancy, 'title')->key());
        $this->assertSame('company:'.$vacancy->company_id.':description', TranslatableField::for($vacancy->company, 'description')->key());

        foreach ([
            fn () => TranslatableField::for($vacancy, 'slug'),
            fn () => TranslatableField::for($vacancy->company, 'name'),
            fn () => TranslatableField::for($vacancy->company, 'title'),
            fn () => TranslatableField::for(new CandidateProfile(['headline' => 'Dev']), 'headline'),
            fn () => TranslatableField::for(new CandidateProfile(['bio' => 'Dev']), 'bio'),
            fn () => new TranslatableField('application_note', 1, 'body', 'x'),
        ] as $build) {
            try {
                $build();
                $this->fail('Expected the field to be refused.');
            } catch (InvalidArgumentException) {
                $this->addToAssertionCount(1);
            }
        }

        $this->assertSame(0, $this->provider->callCount());
    }

    public function test_blank_fields_are_skipped_and_a_batch_is_one_provider_call(): void
    {
        $vacancy = $this->vacancy(['description' => '   ']);
        $other = $this->vacancy(['title' => 'Alt titlu']);
        $fields = [...$this->fields($vacancy), ...$this->fields($other, 'title')];

        $payload = $this->translator()->translateMissing($fields, 'en', 'c');

        $this->assertSame(['vacancy:'.$vacancy->id.':title', 'vacancy:'.$other->id.':title'], array_keys($payload['items']));
        $this->assertSame(1, $this->provider->callCount());
        $this->assertCount(2, $this->provider->calls[0]['texts']);
        $this->assertArrayNotHasKey('vacancy:'.$vacancy->id.':description', $this->translator()->lookup($fields, 'en'));
    }

    public function test_permanently_deleting_the_record_deletes_its_translations_but_a_soft_delete_does_not(): void
    {
        $vacancy = $this->vacancy();
        $keep = $this->vacancy(['title' => 'Alt titlu']);
        $company = $vacancy->company;

        $this->translator()->translateMissing([
            ...$this->fields($vacancy),
            ...$this->fields($keep, 'title'),
            TranslatableField::for($company->forceFill(['description' => 'Despre noi']), 'description'),
        ], 'en', 'c');
        $this->assertSame(4, ContentTranslation::query()->count());

        $vacancy->delete();
        $this->assertSame(4, ContentTranslation::query()->count(), 'a soft delete can be restored, so the cache stays');

        $vacancy->forceDelete();
        $this->assertSame(2, ContentTranslation::query()->count());
        $this->assertSame(0, ContentTranslation::query()->where('translatable_type', 'vacancy')->where('translatable_id', $vacancy->id)->count());

        $company->forceDelete();
        $this->assertSame(0, ContentTranslation::query()->where('translatable_type', 'company')->count());
        $this->assertSame(1, ContentTranslation::query()->where('translatable_id', $keep->id)->count());
    }

    /** A cache store whose every call fails, like a locked SQLite `cache` table (spec 005 Finding 14). */
    private function brokenCache(): CacheRepository
    {
        $cache = Mockery::mock(CacheRepository::class);
        foreach (['add', 'increment', 'decrement', 'get', 'put', 'has', 'forget'] as $method) {
            $cache->shouldReceive($method)->andThrow(new RuntimeException('SQLSTATE[HY000]: database is locked'));
        }

        return $cache;
    }

    /** @param  list<TranslatableField>  $fields */
    private function assertUnavailableWithoutProviderCall(array $payload, array $fields): void
    {
        $this->assertSame('en', $payload['locale']);
        foreach ($fields as $field) {
            $this->assertSame(ContentTranslator::unavailable(), $payload['items'][$field->key()]);
        }
        $this->assertSame(0, $this->provider->callCount());
        $this->assertSame(0, ContentTranslation::query()->count());
    }

    public function test_a_failing_cache_store_in_the_budget_check_ends_as_unavailable_not_an_exception(): void
    {
        Log::spy();
        $this->app->instance(CacheRepository::class, $this->brokenCache());
        $fields = $this->fields($this->vacancy());

        $payload = $this->translator()->translateMissing($fields, 'en', 'c');

        $this->assertUnavailableWithoutProviderCall($payload, $fields);
        // Warning level, exception class only: no vacancy text or SQL in the log.
        Log::shouldHaveReceived('warning')->with(Mockery::type('string'), ['exception' => RuntimeException::class]);
    }

    public function test_a_failing_rate_limiter_ends_as_unavailable_not_an_exception(): void
    {
        $this->app->instance(RateLimiter::class, new class(cache()->store()) extends RateLimiter
        {
            public function tooManyAttempts($key, $maxAttempts)
            {
                throw new RuntimeException('limiter store down');
            }
        });
        $fields = $this->fields($this->vacancy());

        $this->assertUnavailableWithoutProviderCall($this->translator()->translateMissing($fields, 'en', 'c'), $fields);
    }

    public function test_a_failing_cache_table_read_degrades_lookup_to_misses_and_the_follow_up_to_unavailable(): void
    {
        $fields = $this->fields($this->vacancy());
        Schema::drop('content_translations');

        $this->assertSame(
            [$fields[0]->key() => null, $fields[1]->key() => null],
            $this->translator()->lookup($fields, 'en'),
        );

        $payload = $this->translator()->translateMissing($fields, 'en', 'c');
        $this->assertSame('en', $payload['locale']);
        $this->assertSame(ContentTranslator::unavailable(), $payload['items'][$fields[0]->key()]);
        $this->assertSame(ContentTranslator::unavailable(), $payload['items'][$fields[1]->key()]);
        $this->assertSame(0, $this->provider->callCount());
    }

    public function test_a_failed_store_after_a_successful_provider_call_still_returns_the_translation_uncached(): void
    {
        $fields = $this->fields($this->vacancy(), 'title');
        ContentTranslation::creating(function (): void {
            throw new RuntimeException('disk full');
        });

        $payload = $this->translator()->translateMissing($fields, 'en', 'c');

        $this->assertSame(
            ['status' => 'translated', 'text' => '[en] Dezvoltator Senior', 'source_locale' => 'ro'],
            $payload['items'][$fields[0]->key()],
        );
        $this->assertSame(1, $this->provider->callCount());
        $this->assertSame(0, ContentTranslation::query()->count(), 'nothing half-stored');
    }

    public function test_a_query_builder_force_delete_of_vacancies_deletes_their_translations(): void
    {
        $gone = $this->vacancy();
        $kept = $this->vacancy(['title' => 'Alt titlu']);
        $this->translator()->translateMissing([...$this->fields($gone), ...$this->fields($kept, 'title')], 'en', 'c');
        $this->assertSame(3, ContentTranslation::query()->count());

        Vacancy::withTrashed()->whereKey($gone->id)->forceDelete();

        $this->assertNull(Vacancy::withTrashed()->find($gone->id));
        $this->assertSame(0, ContentTranslation::query()->where('translatable_id', $gone->id)->count());
        $this->assertSame(1, ContentTranslation::query()->where('translatable_id', $kept->id)->count());
    }

    public function test_force_deleting_a_company_deletes_the_translations_of_its_cascaded_vacancies(): void
    {
        // Real database cascade, as in production: vacancies.company_id ON DELETE CASCADE.
        DB::statement('PRAGMA foreign_keys = ON');

        $company = $this->makeCompany();
        $first = $this->makeVacancy($company, ['title' => 'Primul']);
        $second = $this->makeVacancy($company, ['title' => 'Al doilea']);
        $trashed = $this->makeVacancy($company, ['title' => 'Arhivat']);
        $trashed->delete();
        $other = $this->vacancy(['title' => 'Alta companie']);

        $fields = array_map(fn (Vacancy $v) => TranslatableField::for($v, 'title'), [$first, $second, $trashed, $other]);
        $this->translator()->translateMissing($fields, 'en', 'c');
        $this->assertSame(4, ContentTranslation::query()->count());

        $company->forceDelete();

        $this->assertSame(0, Vacancy::withTrashed()->where('company_id', $company->id)->count());
        $this->assertSame([$other->id], ContentTranslation::query()->pluck('translatable_id')->all());
    }
}

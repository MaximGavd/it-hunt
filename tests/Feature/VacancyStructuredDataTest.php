<?php

namespace Tests\Feature;

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\ContentTranslation;
use App\Models\Vacancy;
use App\Services\Translation\TranslationProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\Support\FakeTranslationProvider;
use Tests\TestCase;

/**
 * Spec 005 T031 (FR-427): structured data, meta tags and the page title are
 * built from the original vacancy fields even when the page is viewed in
 * another language and translations are cached.
 *
 * The app does not emit JobPosting JSON-LD or description/Open Graph meta yet
 * (SEO is an open 001 gap), so this test pins the contract that exists today
 * (originals in the Inertia page, nothing translated outside it) and checks
 * any `<title>`, `<meta>` and `ld+json` block the document does emit, so the
 * day structured data lands it cannot be fed from a translation.
 */
class VacancyStructuredDataTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private const TITLE = 'Senior React Developer';

    private const DESCRIPTION = 'Build fast interfaces for our hiring platform.';

    private FakeTranslationProvider $provider;

    protected function setUp(): void
    {
        parent::setUp();

        config(['translation.driver' => 'fake', 'translation.glossary' => []]);
        $this->provider = new FakeTranslationProvider('en');
        $this->app->instance(TranslationProvider::class, $this->provider);

        $this->makeVacancy($this->makeCompany(), [
            'slug' => 'senior-react-developer',
            'title' => self::TITLE,
            'description' => self::DESCRIPTION,
            'meta_title' => 'Senior React jobs in Chisinau',
            'meta_description' => 'Apply for a senior React role.',
        ]);
    }

    /** Cache the Romanian translation, as a first visitor's deferred request would. */
    private function cacheRomanianTranslation(): void
    {
        $version = app(HandleInertiaRequests::class)->version(request());

        $this->withSession(['language' => 'ro'])->get('/jobs/senior-react-developer', array_filter([
            'X-Inertia' => 'true',
            'X-Inertia-Version' => $version,
            'X-Inertia-Partial-Component' => 'vacancy',
            'X-Inertia-Partial-Data' => 'contentTranslations',
        ]))->assertOk();

        $this->assertSame(2, ContentTranslation::query()->where('locale', 'ro')->count());
    }

    /** The document with the serialized Inertia page removed: head, meta, JSON-LD, markup. */
    private function documentOutsideThePage(TestResponse $response): string
    {
        return (string) preg_replace('/\sdata-page="[^"]*"/', '', $response->getContent());
    }

    public function test_the_ro_view_keeps_originals_in_the_page_title_meta_and_structured_data(): void
    {
        $this->cacheRomanianTranslation();

        $response = $this->withSession(['language' => 'ro'])->get('/jobs/senior-react-developer');

        $response->assertOk()->assertSee('<html lang="ro"', false)->assertInertia(fn (Assert $page) => $page
            ->where('locale', 'ro')
            ->where('vacancy.title', self::TITLE)
            ->where('vacancy.description', self::DESCRIPTION)
            ->where('translated.title.text', '[ro] '.self::TITLE)
            ->where('translated.description.text', '[ro] '.self::DESCRIPTION)
        );

        $document = $this->documentOutsideThePage($response);
        $this->assertStringNotContainsString('[ro]', $document, 'no translated text outside the Inertia page');

        // Every <title>, <meta> and JSON-LD block the document carries.
        preg_match_all('/<(?:title|meta)\b[^>]*>(?:[^<]*<\/title>)?/i', $document, $tags);
        preg_match_all('#<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>#is', $document, $blocks);

        foreach ([...$tags[0], ...$blocks[1]] as $emitted) {
            $this->assertStringNotContainsString('[ro]', $emitted);
        }

        foreach ($blocks[1] as $json) {
            $data = json_decode($json, true);
            if (($data['@type'] ?? null) === 'JobPosting') {
                $this->assertSame(self::TITLE, $data['title']);
                $this->assertStringContainsString(self::DESCRIPTION, (string) $data['description']);
            }
        }
    }

    public function test_the_original_meta_fields_and_search_cards_are_untouched_by_translation(): void
    {
        $this->cacheRomanianTranslation();

        $vacancy = Vacancy::query()->where('slug', 'senior-react-developer')->sole();
        $this->assertSame(self::TITLE, $vacancy->title);
        $this->assertSame(self::DESCRIPTION, $vacancy->description);
        $this->assertSame('Senior React jobs in Chisinau', $vacancy->meta_title);
        $this->assertSame('Apply for a senior React role.', $vacancy->meta_description);

        $response = $this->withSession(['language' => 'ro'])->get('/jobs');
        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('results.0.title', self::TITLE)
            ->where('results.0.translated.title.text', '[ro] '.self::TITLE)
        );
        $this->assertStringNotContainsString('[ro]', $this->documentOutsideThePage($response));
    }
}

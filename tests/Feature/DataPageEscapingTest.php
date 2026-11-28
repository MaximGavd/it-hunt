<?php

namespace Tests\Feature;

use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 005 NFR-400 / SC-408: the `@inertia` override writes Unicode as-is
 * into the first-load `data-page` attribute (AppServiceProvider::boot()).
 * That must not weaken escaping: whatever a vacancy title or a catalogue
 * value contains, nothing may break out of the attribute, the attribute must
 * decode to the same props the XHR delivers, and Cyrillic stays unescaped.
 */
class DataPageEscapingTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    /** Quote, tag break-outs, apostrophe, ampersand, comment opener, both JS line terminators and an emoji. */
    private const HOSTILE = "\"><script>alert(1)</script> ' & </script><!-- \u{2028} \u{2029} 😀";

    private string $fixtureLang;

    protected function setUp(): void
    {
        parent::setUp();

        $this->fixtureLang = sys_get_temp_dir().'/data-page-escaping-test-'.uniqid();
        File::ensureDirectoryExists($this->fixtureLang);
        app('translator')->addJsonPath($this->fixtureLang);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->fixtureLang);

        parent::tearDown();
    }

    /** The raw text of the `data-page` attribute of a first-load response, still HTML-escaped. */
    private function rawAttribute(string $html): string
    {
        $this->assertSame(1, preg_match('/<div id="app" data-page="([^"]*)"><\/div>/', $html, $match), 'one well-formed data-page attribute');

        return $match[1];
    }

    private function decodedPage(string $html): array
    {
        return json_decode(html_entity_decode($this->rawAttribute($html), ENT_QUOTES | ENT_HTML5), true, flags: JSON_THROW_ON_ERROR);
    }

    /** The follow-up JSON request Inertia sends on a visit or after a language switch. */
    private function inertiaJson(string $url, string $language): array
    {
        return $this->withSession(['language' => $language])->get($url, [
            'X-Inertia' => 'true',
            'X-Inertia-Version' => app(HandleInertiaRequests::class)->version(request()),
        ])->assertOk()->json();
    }

    private function assertAttributeIsInert(string $attribute): void
    {
        foreach (['<', '>', "'", '"'] as $raw) {
            $this->assertStringNotContainsString($raw, $attribute, "a raw {$raw} would leave the attribute");
        }

        // Every ampersand starts one of the entities htmlspecialchars writes.
        $this->assertSame(0, preg_match('/&(?!(?:amp|lt|gt|quot|#0?39|#x27);)/', $attribute), 'a bare & in the attribute');

        // JSON keeps the line terminators escaped even with JSON_UNESCAPED_UNICODE.
        $this->assertStringNotContainsString("\u{2028}", $attribute);
        $this->assertStringNotContainsString("\u{2029}", $attribute);
    }

    public function test_a_hostile_vacancy_title_stays_inside_the_attribute_and_round_trips(): void
    {
        $title = 'Разработчик '.self::HOSTILE;
        $this->makeVacancy($this->makeCompany(), ['slug' => 'hostile-title', 'title' => $title]);

        $html = $this->withSession(['language' => 'ru'])->get('/jobs/hostile-title')->assertOk()->getContent();

        $this->assertAttributeIsInert($this->rawAttribute($html));
        $this->assertStringNotContainsString('<script>alert(1)</script>', $html, 'the title is never written as markup');
        $this->assertSame($title, $this->decodedPage($html)['props']['vacancy']['title']);
    }

    public function test_the_xhr_response_carries_the_same_props_as_the_first_load(): void
    {
        $title = 'Разработчик '.self::HOSTILE;
        $this->makeVacancy($this->makeCompany(), ['slug' => 'hostile-title', 'title' => $title]);

        $firstLoad = $this->decodedPage($this->withSession(['language' => 'ru'])->get('/jobs/hostile-title')->assertOk()->getContent());
        $xhr = $this->inertiaJson('/jobs/hostile-title', 'ru');

        $this->assertSame($title, $xhr['props']['vacancy']['title']);
        // `quote` is a random Inspiring quote on every request; everything else must match.
        unset($firstLoad['props']['quote'], $xhr['props']['quote']);

        $this->assertSame($firstLoad['props'], $xhr['props'], 'first-load attribute and XHR JSON decode to identical props');
        $this->assertSame($firstLoad['component'], $xhr['component']);
        $this->assertSame($firstLoad['url'], $xhr['url']);
    }

    public function test_a_hostile_catalogue_value_stays_inside_the_attribute_and_round_trips(): void
    {
        $value = 'Найдите '.self::HOSTILE;
        File::put($this->fixtureLang.'/ru.json', json_encode(['Find your next IT job' => $value], JSON_UNESCAPED_UNICODE));
        app('translator')->setLoaded([]);

        $html = $this->withSession(['language' => 'ru'])->get('/jobs')->assertOk()->getContent();

        $this->assertAttributeIsInert($this->rawAttribute($html));
        $this->assertStringNotContainsString('<script>alert(1)</script>', $html);

        $firstLoad = $this->decodedPage($html);
        $this->assertSame($value, $firstLoad['props']['translations']['Find your next IT job']);
        $this->assertSame($firstLoad['props']['translations'], $this->inertiaJson('/jobs', 'ru')['props']['translations']);
    }

    public function test_the_first_load_markup_carries_cyrillic_and_emoji_unescaped(): void
    {
        $this->makeVacancy($this->makeCompany(), ['slug' => 'kirilitsa', 'title' => 'Старший разработчик 😀']);

        $html = $this->withSession(['language' => 'ru'])->get('/jobs/kirilitsa')->assertOk()->getContent();
        $attribute = $this->rawAttribute($html);

        $this->assertStringContainsString('Старший разработчик 😀', $attribute);
        $this->assertSame(0, preg_match('/\\\\u[0-9a-f]{4}/i', $attribute), 'no \\uXXXX escapes in the attribute');
    }
}

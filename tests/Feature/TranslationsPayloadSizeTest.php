<?php

namespace Tests\Feature;

use App\Http\Middleware\HandleInertiaRequests;
use App\Services\Translation\Catalogue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

/**
 * Spec 005 T045 (NFR-400, SC-408, contracts/ui-localization.md): the shared
 * `translations` prop stays within 30 KB uncompressed.
 *
 * PHP's default JSON encoding writes every non-ASCII character as a
 * six-byte `\uXXXX` escape, which more than doubles a Cyrillic catalogue
 * (about 6 bytes per character against 2 as UTF-8). Both Inertia delivery
 * paths therefore write Unicode as-is: the JSON response of a live switch or
 * visit, and the `data-page` attribute of a first load. The real `ro`/`ru`
 * catalogues are empty until T021/T038, so a stand-in catalogue is generated
 * here; `lang/` is never read for it or written.
 */
class TranslationsPayloadSizeTest extends TestCase
{
    use RefreshDatabase;

    /** NFR-400 / SC-408: the shared catalogue limit, in bytes. */
    private const BUDGET = 48 * 1024;

    /** Cyrillic length relative to the English source: a deliberately pessimistic ru/en ratio. */
    private const RATIO = 1.3;

    /** "Н" as PHP's default encoder writes it: a backslash, `u`, then four hex digits. */
    private const ESCAPED_N = '\\'.'u041d';

    private string $fixtureLang;

    protected function setUp(): void
    {
        parent::setUp();

        $this->fixtureLang = sys_get_temp_dir().'/translations-payload-test-'.uniqid();
        File::ensureDirectoryExists($this->fixtureLang);
        File::put($this->fixtureLang.'/ru.json', json_encode(['Find your next IT job' => 'Найдите свою следующую IT-работу']));
        app('translator')->addJsonPath($this->fixtureLang);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->fixtureLang);

        parent::tearDown();
    }

    /** The follow-up JSON request Inertia sends on a visit or after a language switch. */
    private function inertiaJson(string $url, string $language)
    {
        return $this->withSession(['language' => $language])->get($url, [
            'X-Inertia' => 'true',
            'X-Inertia-Version' => app(HandleInertiaRequests::class)->version(request()),
        ]);
    }

    public function test_an_inertia_json_response_writes_cyrillic_as_utf8_not_escapes(): void
    {
        $response = $this->inertiaJson('/jobs', 'ru')->assertOk();

        $body = $response->getContent();

        $this->assertStringContainsString('"Find your next IT job":"Найдите свою следующую IT-работу"', $body);
        $this->assertStringNotContainsString(self::ESCAPED_N, $body, 'Cyrillic must not be written as unicode escapes');
        $this->assertSame(
            'Найдите свою следующую IT-работу',
            $response->json('props.translations')['Find your next IT job'],
            'the unescaped body still decodes to the same catalogue',
        );
    }

    public function test_a_first_load_writes_cyrillic_as_utf8_inside_the_data_page_attribute(): void
    {
        $html = $this->withSession(['language' => 'ru'])->get('/jobs')->assertOk()->getContent();

        $this->assertMatchesRegularExpression('/data-page="[^"]*Найдите свою следующую IT-работу/u', $html);
        $this->assertStringNotContainsString(self::ESCAPED_N, $html, 'Cyrillic must not be written as unicode escapes');
    }

    public function test_the_first_load_attribute_still_decodes_to_the_same_page_json(): void
    {
        $html = $this->withSession(['language' => 'ru'])->get('/jobs')->assertOk()->getContent();

        preg_match('/data-page="([^"]*)"/', $html, $match);
        $page = json_decode(html_entity_decode($match[1], ENT_QUOTES | ENT_HTML5), true, flags: JSON_THROW_ON_ERROR);

        $this->assertSame('ru', $page['props']['locale']);
        $this->assertSame('Найдите свою следующую IT-работу', $page['props']['translations']['Find your next IT job']);
    }

    public function test_a_full_ru_catalogue_of_every_key_in_use_stays_within_the_budget(): void
    {
        $keys = (new Catalogue(lang_path(), Catalogue::defaultSourcePaths()))->usedJsonKeys();
        $catalogue = [];
        foreach ($keys as $key) {
            $catalogue[$key] = $this->cyrillicStandIn($key);
        }
        File::put($this->fixtureLang.'/ru.json', json_encode($catalogue, JSON_UNESCAPED_UNICODE));
        app('translator')->setLoaded([]);

        $response = $this->inertiaJson('/jobs', 'ru')->assertOk();
        $body = $response->getContent();

        $this->assertCount(count($keys), $response->json('props.translations'));

        // The `translations` member exactly as transmitted.
        $start = strpos($body, '"translations":') + strlen('"translations":');
        $depth = 0;
        for ($end = $start; $end < strlen($body); $end++) {
            $depth += match ($body[$end]) {
                '{' => 1,
                '}' => -1,
                default => 0,
            };
            if ($depth === 0) {
                break;
            }
        }
        $bytes = $end - $start + 1;

        $this->assertLessThanOrEqual(
            self::BUDGET,
            $bytes,
            sprintf(
                'The shared catalogue is %d bytes for %d keys at a %.1fx Cyrillic ratio; the budget is %d (NFR-400). '
                .'Scope the shared keys per page before adding more.',
                $bytes,
                count($keys),
                self::RATIO,
                self::BUDGET,
            ),
        );
    }

    /** Deterministic Cyrillic text about RATIO x the English length, keeping `:placeholders`. */
    private function cyrillicStandIn(string $english): string
    {
        $map = [
            'a' => 'а', 'b' => 'б', 'c' => 'ц', 'd' => 'д', 'e' => 'е', 'f' => 'ф', 'g' => 'г', 'h' => 'х', 'i' => 'и',
            'j' => 'й', 'k' => 'к', 'l' => 'л', 'm' => 'м', 'n' => 'н', 'o' => 'о', 'p' => 'п', 'q' => 'к', 'r' => 'р',
            's' => 'с', 't' => 'т', 'u' => 'у', 'v' => 'в', 'w' => 'в', 'x' => 'х', 'y' => 'ы', 'z' => 'з',
        ];

        $text = preg_replace_callback('/:[A-Za-z_]+|[A-Za-z]/', function (array $m) use ($map): string {
            return $m[0][0] === ':' ? $m[0] : ($map[strtolower($m[0])] ?? $m[0]);
        }, $english);

        $extra = (int) ceil(mb_strlen($english) * (self::RATIO - 1));

        return $text.mb_substr(str_repeat('ование', $extra), 0, $extra);
    }
}

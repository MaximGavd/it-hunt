<?php

namespace Tests\Feature;

use App\Services\Translation\Catalogue;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 005 FR-403 / SC-409: error pages follow the active language. The
 * `resources/views/errors` views set `<html lang>` from the locale and wrap
 * their titles in `__()` with the English text as key, so `i18n:check` and
 * `i18n:fill` see them.
 */
class ErrorPagesLocaleTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private string $fixtureLang;

    protected function setUp(): void
    {
        parent::setUp();

        $this->fixtureLang = sys_get_temp_dir().'/error-pages-test-'.uniqid();
        File::ensureDirectoryExists($this->fixtureLang);
        File::put($this->fixtureLang.'/ru.json', json_encode(['Forbidden' => 'Доступ запрещён'], JSON_UNESCAPED_UNICODE));
        File::put($this->fixtureLang.'/ro.json', json_encode([
            'Not Found' => 'Negăsit',
            'Page Expired' => 'Pagină expirată',
        ], JSON_UNESCAPED_UNICODE));
        app('translator')->addJsonPath($this->fixtureLang);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->fixtureLang);

        parent::tearDown();
    }

    private function forbiddenPublish(string $language)
    {
        $company = $this->makeCompany(verified: false);
        $vacancy = $this->makeVacancy($company, ['status' => 'draft', 'published_at' => null]);

        return $this->actingAs($this->makeHr($company))
            ->withSession(['language' => $language])
            ->post("/employer/vacancies/{$vacancy->id}/publish");
    }

    public function test_publish_gate_403_follows_the_active_language(): void
    {
        $this->forbiddenPublish('ru')
            ->assertForbidden()
            ->assertSee('<html lang="ru">', false)
            ->assertSee('<title>Доступ запрещён</title>', false);
    }

    public function test_publish_gate_403_is_unchanged_in_english(): void
    {
        $this->forbiddenPublish('en')
            ->assertForbidden()
            ->assertSee('<html lang="en">', false)
            ->assertSee('<title>Forbidden</title>', false);
    }

    public function test_unknown_page_404_follows_the_session_language(): void
    {
        $this->withSession(['language' => 'ro'])
            ->get('/no-such-page')
            ->assertNotFound()
            ->assertSee('<html lang="ro">', false)
            ->assertSee('<title>Negăsit</title>', false);
    }

    public function test_unknown_page_404_follows_the_language_cookie(): void
    {
        $this->withCookie('settings_language', 'ro')
            ->get('/no-such-page')
            ->assertNotFound()
            ->assertSee('<html lang="ro">', false);
    }

    public function test_expired_page_419_reads_the_language_before_set_locale_ran(): void
    {
        // A route with the session middleware but without SetLocale, like a request
        // the CSRF check rejects earlier in the web group.
        Route::middleware([EncryptCookies::class, StartSession::class])
            ->get('/expired-before-set-locale', fn () => abort(419));

        $this->withSession(['language' => 'ro'])
            ->get('/expired-before-set-locale')
            ->assertStatus(419)
            ->assertSee('<html lang="ro">', false)
            ->assertSee('<title>Pagină expirată</title>', false);
    }

    public function test_every_error_view_string_is_a_catalogue_key_and_so_is_the_keyword_marker(): void
    {
        $keys = (new Catalogue(lang_path(), Catalogue::defaultSourcePaths()))->usedKeys();

        foreach ([
            'Unauthorized', 'Payment Required', 'Forbidden', 'Not Found', 'Page Expired',
            'Too Many Requests', 'Server Error', 'Service Unavailable', '·kw',
        ] as $key) {
            $this->assertContains($key, $keys, "`{$key}` is not extracted by i18n:check");
        }
    }
}

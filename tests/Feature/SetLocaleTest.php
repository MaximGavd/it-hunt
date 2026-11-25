<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * Spec 005 foundation: SetLocale resolves session → cookie → en (FR-402),
 * `<html lang>` follows it (FR-403), and only the active language's catalogue
 * is shared to React (FR-410, NFR-400).
 */
class SetLocaleTest extends TestCase
{
    use RefreshDatabase;

    private string $fixtureLang;

    protected function setUp(): void
    {
        parent::setUp();

        // Fixture catalogue merged by Laravel's JSON loader; real lang/ is untouched.
        $this->fixtureLang = sys_get_temp_dir().'/set-locale-test-'.uniqid();
        File::ensureDirectoryExists($this->fixtureLang);
        File::put($this->fixtureLang.'/ro.json', json_encode(['Find a job' => 'Găsește un job']));
        File::put($this->fixtureLang.'/ru.json', json_encode(['Find a job' => 'Найти работу']));
        app('translator')->addJsonPath($this->fixtureLang);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->fixtureLang);

        parent::tearDown();
    }

    public function test_defaults_to_english_with_an_empty_catalogue(): void
    {
        $this->get('/')
            ->assertSee('<html lang="en"', false)
            ->assertInertia(fn (Assert $page) => $page
                ->where('locale', 'en')
                ->where('settings.language', 'en')
                ->where('translations', [])
            );

        $this->assertSame('en', app()->getLocale());
    }

    public function test_session_language_sets_locale_html_lang_and_only_that_catalogue(): void
    {
        $this->withSession(['language' => 'ro'])
            ->get('/')
            ->assertSee('<html lang="ro"', false)
            ->assertInertia(fn (Assert $page) => $page
                ->where('locale', 'ro')
                ->where('settings.language', 'ro')
                ->where('translations', ['Find a job' => 'Găsește un job'])
            );

        $this->assertSame('ro', app()->getLocale());
    }

    public function test_encrypted_cookie_is_used_when_the_session_has_no_language(): void
    {
        $this->withCookie('settings_language', 'ru')
            ->get('/')
            ->assertSee('<html lang="ru"', false)
            ->assertInertia(fn (Assert $page) => $page
                ->where('locale', 'ru')
                ->where('settings.language', 'ru')
                ->where('translations', ['Find a job' => 'Найти работу'])
            );
    }

    public function test_session_wins_over_cookie(): void
    {
        $this->withSession(['language' => 'ro'])
            ->withCookie('settings_language', 'ru')
            ->get('/')
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'ro'));
    }

    public function test_unsupported_values_fall_through_to_the_next_source_then_english(): void
    {
        $this->withSession(['language' => 'English'])
            ->withCookie('settings_language', 'ru')
            ->get('/')
            ->assertInertia(fn (Assert $page) => $page
                ->where('locale', 'ru')
                ->where('settings.language', 'ru')
            );

        $this->withSession(['language' => 'de'])
            ->withCookie('settings_language', 'xx')
            ->get('/')
            ->assertSee('<html lang="en"', false)
            ->assertInertia(fn (Assert $page) => $page
                ->where('locale', 'en')
                ->where('settings.language', 'en')
            );
    }

    public function test_switching_language_changes_the_next_response_without_changing_the_url(): void
    {
        $this->from('/jobs')
            ->post('/settings/popup', ['group' => 'language', 'value' => 'ro'])
            ->assertRedirect('/jobs');

        $this->get('/jobs')->assertInertia(fn (Assert $page) => $page
            ->where('locale', 'ro')
            ->where('translations', ['Find a job' => 'Găsește un job'])
        );
    }
}

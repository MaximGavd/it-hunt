<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 005 US1: the live language switch (FR-400, FR-402, SC-400) and
 * server-generated auth messages in the active language (FR-405).
 *
 * The real ro/ru catalogues are filled later (T021), so Romanian and Russian
 * lines are injected into the translator for these tests only; `lang/` is
 * never read for them or written.
 */
class LanguageSwitchTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private string $fixtureLang;

    protected function setUp(): void
    {
        parent::setUp();

        $this->fixtureLang = sys_get_temp_dir().'/language-switch-test-'.uniqid();
        File::ensureDirectoryExists($this->fixtureLang);
        File::put($this->fixtureLang.'/ro.json', json_encode([
            'Find your next IT job' => 'Găsește următorul tău job IT',
            'A reset link will be sent if the account exists.' => 'Un link de resetare va fi trimis dacă contul există.',
            'Application submitted. The employer will contact you by email.' => 'Candidatura a fost trimisă. Angajatorul vă va contacta prin e-mail.',
            'An application with this email already exists for this vacancy.' => 'Există deja o candidatură cu acest e-mail pentru acest post.',
        ]));
        File::put($this->fixtureLang.'/ru.json', json_encode([
            'Find your next IT job' => 'Найдите свою следующую IT-работу',
        ]));
        app('translator')->addJsonPath($this->fixtureLang);

        app('translator')->addLines([
            'auth.failed' => 'Aceste date de autentificare nu corespund înregistrărilor noastre.',
            'validation.required' => 'Câmpul :attribute este obligatoriu.',
            'validation.confirmed' => 'Confirmarea câmpului :attribute nu se potrivește.',
            'validation.attributes.name' => 'nume',
            'validation.attributes.password' => 'parolă',
        ], 'ro');
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->fixtureLang);

        parent::tearDown();
    }

    private function switchLanguage(string $language, string $from = '/jobs'): \Illuminate\Testing\TestResponse
    {
        return $this->from($from)->post('/settings/popup', ['group' => 'language', 'value' => $language]);
    }

    // ── T013: POST /settings/popup → next Inertia response (FR-400/402, SC-400) ──

    public function test_switching_language_redirects_back_to_the_same_url_with_the_new_locale_and_catalogue(): void
    {
        $this->get('/jobs')->assertInertia(fn (Assert $page) => $page
            ->where('locale', 'en')
            ->where('translations', [])
        );

        $this->from('/jobs?q=react')
            ->followingRedirects()
            ->post('/settings/popup', ['group' => 'language', 'value' => 'ro'])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('search')
                ->url('/jobs?q=react')
                ->where('locale', 'ro')
                ->where('settings.language', 'ro')
                ->where('translations.Find your next IT job', 'Găsește următorul tău job IT')
                ->where('translations', fn ($translations) => count($translations) === 4)
            );

        $this->assertSame('ro', app()->getLocale());
    }

    public function test_the_inertia_visit_after_the_switch_carries_only_the_new_language(): void
    {
        $this->switchLanguage('ro')->assertRedirect('/jobs');

        $this->switchLanguage('ru')
            ->assertRedirect('/jobs')
            ->assertCookie('settings_language', 'ru');

        $version = app(\App\Http\Middleware\HandleInertiaRequests::class)->version(request());

        $this->get('/jobs', array_filter([
            'X-Inertia' => 'true',
            'X-Inertia-Version' => $version,
        ]))
            ->assertOk()
            ->assertHeader('X-Inertia', 'true')
            ->assertJsonPath('url', '/jobs')
            ->assertJsonPath('props.locale', 'ru')
            ->assertJsonPath('props.settings.language', 'ru')
            ->assertJsonPath('props.translations', ['Find your next IT job' => 'Найдите свою следующую IT-работу']);

        $this->assertSame('ru', app()->getLocale());

        $this->switchLanguage('en');

        $this->get('/jobs')
            ->assertSee('<html lang="en"', false)
            ->assertInertia(fn (Assert $page) => $page
                ->where('locale', 'en')
                ->where('translations', [])
            );
        $this->assertSame('en', app()->getLocale());
    }

    public function test_the_server_rendered_html_lang_follows_the_switch(): void
    {
        $this->switchLanguage('ro', '/');

        $this->get('/')->assertSee('<html lang="ro"', false);
    }

    public function test_the_stored_cookie_alone_restores_the_language_on_a_later_visit(): void
    {
        $this->switchLanguage('ro')->assertCookie('settings_language', 'ro');

        // A new browser session: no server session, only the 1-year cookie.
        $this->flushSession();

        $this->withCookie('settings_language', 'ro')
            ->get('/jobs')
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'ro'));
    }

    public function test_an_unsupported_language_is_rejected_and_the_locale_is_unchanged(): void
    {
        $this->switchLanguage('ro');

        $this->switchLanguage('de')->assertSessionHasErrors('value');

        $this->get('/jobs')->assertInertia(fn (Assert $page) => $page->where('locale', 'ro'));
    }

    // ── T014: server messages in the active language (FR-405) ──

    public function test_failed_login_returns_the_auth_error_in_romanian(): void
    {
        $user = User::factory()->create();

        $this->switchLanguage('ro', '/login');

        $this->from('/login')
            ->post('/login', ['email' => $user->email, 'password' => 'wrong-password'])
            ->assertRedirect('/login')
            ->assertSessionHasErrors([
                'email' => 'Aceste date de autentificare nu corespund înregistrărilor noastre.',
            ]);

        $this->assertGuest();
    }

    public function test_failed_login_stays_english_when_english_is_active(): void
    {
        $user = User::factory()->create();

        $this->from('/login')
            ->post('/login', ['email' => $user->email, 'password' => 'wrong-password'])
            ->assertSessionHasErrors([
                'email' => 'These credentials do not match our records.',
            ]);
    }

    public function test_login_field_validation_is_in_romanian(): void
    {
        $this->switchLanguage('ro', '/login');

        $this->from('/login')
            ->post('/login', ['email' => '', 'password' => ''])
            ->assertSessionHasErrors([
                'email' => 'Câmpul email este obligatoriu.',
                'password' => 'Câmpul parolă este obligatoriu.',
            ]);
    }

    public function test_register_validation_is_in_romanian(): void
    {
        $this->switchLanguage('ro', '/register');

        $this->from('/register')
            ->post('/register', [
                'name' => '',
                'email' => 'new@example.com',
                'password' => 'password-123',
                'password_confirmation' => 'something-else',
            ])
            ->assertRedirect('/register')
            ->assertSessionHasErrors([
                'name' => 'Câmpul nume este obligatoriu.',
                'password' => 'Confirmarea câmpului parolă nu se potrivește.',
            ]);

        $this->assertGuest();
    }

    public function test_a_missing_romanian_line_falls_back_to_english(): void
    {
        $this->switchLanguage('ro', '/register');

        // validation.email has no Romanian line in this test → English (FR-404).
        $this->from('/register')
            ->post('/register', [
                'name' => 'Ana',
                'email' => 'not-an-email',
                'password' => 'password-123',
                'password_confirmation' => 'password-123',
            ])
            ->assertSessionHasErrors([
                'email' => 'The email field must be a valid email address.',
            ]);
    }

    public function test_forgot_password_status_is_in_romanian(): void
    {
        $this->switchLanguage('ro', '/forgot-password');

        $this->from('/forgot-password')
            ->post('/forgot-password', ['email' => 'nobody@example.com'])
            ->assertSessionHas('status', 'Un link de resetare va fi trimis dacă contul există.');
    }

    public function test_the_search_empty_state_suggestion_is_in_the_active_language(): void
    {
        $key = 'Try a broader term, e.g. "developer"';
        $romanian = 'Încercați un termen mai larg, de ex. „developer”';

        // A separate fixture path so the shared catalogue above keeps its size.
        $searchLang = $this->fixtureLang.'-search';
        File::ensureDirectoryExists($searchLang);
        File::put($searchLang.'/ro.json', json_encode([$key => $romanian]));
        app('translator')->addJsonPath($searchLang);

        try {
            $this->makeVacancy($this->makeCompany(), ['technologies' => ['Laravel']]);

            $this->get('/jobs?q=zzqqxxnonexistent')->assertInertia(fn (Assert $page) => $page
                ->where('meta.total', 0)
                ->where('suggestions', [$key, 'Laravel'])
            );

            $this->switchLanguage('ro', '/jobs?q=zzqqxxnonexistent');

            $this->get('/jobs?q=zzqqxxnonexistent')->assertInertia(fn (Assert $page) => $page
                ->where('locale', 'ro')
                ->where('meta.total', 0)
                // Interface text translated; the technology name is data and stays as stored.
                ->where('suggestions', [$romanian, 'Laravel'])
            );
        } finally {
            File::deleteDirectory($searchLang);
        }
    }

    public function test_guest_apply_messages_on_the_vacancy_page_are_in_romanian(): void
    {
        Storage::fake('local');
        $vacancy = $this->makeVacancy($this->makeCompany());
        $page = '/jobs/'.$vacancy->slug;
        $payload = fn () => [
            'guest_name' => 'Guest Dev',
            'guest_email' => 'guest@example.com',
            'resume' => UploadedFile::fake()->create('resume.pdf', 100, 'application/pdf'),
        ];

        $this->switchLanguage('ro', $page);

        $this->from($page)
            ->post("/vacancies/{$vacancy->id}/apply", $payload())
            ->assertRedirect($page)
            ->assertSessionHas('success', 'Candidatura a fost trimisă. Angajatorul vă va contacta prin e-mail.');

        $this->from($page)
            ->post("/vacancies/{$vacancy->id}/apply", $payload())
            ->assertSessionHasErrors([
                'guest_email' => 'Există deja o candidatură cu acest e-mail pentru acest post.',
            ]);
    }
}

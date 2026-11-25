<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\User;
use App\Notifications\ApplicationStageChanged;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 005 US4 (FR-450–452, SC-410): an email to a signed-in user uses the
 * language they last chose, an email about a guest application uses the language
 * active at apply time, and a recipient with none gets English, whatever
 * language the HR user triggering the stage change has active.
 *
 * The real ro/ru catalogues are filled later (T043), so a small catalogue is
 * injected for these tests only; `lang/` is never read for them or written.
 */
class NotificationLocaleTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private string $fixtureLang;

    protected function setUp(): void
    {
        parent::setUp();

        $this->fixtureLang = sys_get_temp_dir().'/notification-locale-test-'.uniqid();
        File::ensureDirectoryExists($this->fixtureLang);
        File::put($this->fixtureLang.'/ro.json', json_encode([
            'Update on your application for :vacancy' => 'Actualizare privind candidatura pentru :vacancy',
        ]));
        File::put($this->fixtureLang.'/ru.json', json_encode([
            'Update on your application for :vacancy' => 'Обновление по вашему отклику на :vacancy',
        ]));
        app('translator')->addJsonPath($this->fixtureLang);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->fixtureLang);

        parent::tearDown();
    }

    /** Renders the notification's mail subject the way Laravel does at send time, in `$locale`. */
    private function subjectIn(string $locale, object $notification, object $notifiable): string
    {
        $previous = app()->getLocale();
        app()->setLocale($locale);

        try {
            return $notification->toMail($notifiable)->subject;
        } finally {
            app()->setLocale($previous);
        }
    }

    private function applicationFor(User $talent): Application
    {
        $vacancy = $this->makeVacancy($this->makeCompany());

        return Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $talent->candidateProfile->id,
            'stage' => 'applied',
        ]);
    }

    public function test_language_popup_stores_the_choice_on_a_signed_in_users_account(): void
    {
        $talent = $this->makeCandidate();
        $this->assertNull($talent->fresh()->locale);

        $this->actingAs($talent)->post('/settings/popup', ['group' => 'language', 'value' => 'ro'])
            ->assertRedirect();

        $this->assertSame('ro', $talent->fresh()->locale);
        $this->assertSame('ro', $talent->fresh()->preferredLocale());

        $this->actingAs($talent)->post('/settings/popup', ['group' => 'currency', 'value' => 'USD']);
        $this->assertSame('ro', $talent->fresh()->locale, 'currency does not touch the language');

        $this->actingAs($talent)->post('/settings/popup', ['group' => 'language', 'value' => 'de'])
            ->assertSessionHasErrors('value');
        $this->assertSame('ro', $talent->fresh()->locale, 'unsupported language is never stored');
    }

    public function test_language_popup_still_works_for_guests(): void
    {
        $this->post('/settings/popup', ['group' => 'language', 'value' => 'ru'])
            ->assertRedirect()
            ->assertSessionHas('language', 'ru')
            ->assertCookie('settings_language', 'ru');
    }

    public function test_user_without_a_stored_language_prefers_english_whatever_the_request_language(): void
    {
        $talent = $this->makeCandidate();
        app()->setLocale('ru');

        $this->assertSame('en', $talent->preferredLocale());
    }

    public function test_stage_change_notifies_a_signed_in_talent_in_their_stored_language(): void
    {
        Notification::fake();
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);
        $talent = $this->makeCandidate();
        $talent->forceFill(['locale' => 'ro'])->save();
        $application = Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $talent->candidateProfile->id,
            'stage' => 'applied',
        ]);

        $this->actingAs($hr)->post("/applications/{$application->id}/action", ['action' => 'advance'])
            ->assertSessionHasNoErrors();

        Notification::assertSentTo($talent, ApplicationStageChanged::class, function ($notification, $channels) use ($talent, $vacancy) {
            $this->assertSame(['mail'], $channels);
            // Laravel resolves the send language from the notifiable, not from the request.
            $this->assertSame('ro', $talent->preferredLocale());
            $this->assertNull($notification->locale);
            $this->assertSame(
                'Actualizare privind candidatura pentru '.$vacancy->title,
                $this->subjectIn($talent->preferredLocale(), $notification, $talent),
            );

            return true;
        });
    }

    public function test_guest_application_notified_in_the_language_active_when_applying(): void
    {
        Notification::fake();
        Storage::fake();
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);

        // Guest applies while Russian is active.
        $this->withSession(['language' => 'ru'])
            ->post("/vacancies/{$vacancy->id}/apply", [
                'guest_name' => 'Ion Guest',
                'guest_email' => 'guest@example.com',
                'resume' => UploadedFile::fake()->create('cv.pdf', 10, 'application/pdf'),
            ])->assertSessionHasNoErrors();

        $application = Application::firstOrFail();
        $this->assertSame('ru', $application->locale);

        // HR acts with Romanian active in their session; the guest still gets Russian.
        $this->flushSession();
        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->post("/applications/{$application->id}/action", ['action' => 'invite'])
            ->assertSessionHasNoErrors();

        Notification::assertSentOnDemand(ApplicationStageChanged::class, function ($notification, $channels, $notifiable) use ($vacancy) {
            $this->assertInstanceOf(AnonymousNotifiable::class, $notifiable);
            $this->assertSame('guest@example.com', $notifiable->routes['mail']);
            $this->assertSame('ru', $notification->locale);
            $this->assertSame(
                'Обновление по вашему отклику на '.$vacancy->title,
                $this->subjectIn($notification->locale, $notification, $notifiable),
            );

            return true;
        });
    }

    public function test_registered_apply_records_the_language_active_at_submit_time(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $talent = $this->makeCandidate();

        $this->actingAs($talent)->withSession(['language' => 'ro'])
            ->post("/vacancies/{$vacancy->id}/apply")
            ->assertSessionHasNoErrors();

        $this->assertSame('ro', Application::firstOrFail()->locale);
    }

    public function test_recipient_with_no_stored_language_gets_english_even_when_hr_has_another_active(): void
    {
        Notification::fake();
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $talent = $this->makeCandidate();
        $application = $this->applicationFor($talent);
        $application->update(['vacancy_id' => $this->makeVacancy($company)->id]);

        $guest = Application::create([
            'vacancy_id' => $application->vacancy_id,
            'guest_name' => 'No Locale',
            'guest_email' => 'nolocale@example.com',
            'guest_resume_path' => 'resumes/guests/fake.pdf',
            'stage' => 'applied',
        ]);

        $this->actingAs($hr)->withSession(['language' => 'ru'])
            ->post("/applications/{$application->id}/action", ['action' => 'advance']);
        $this->actingAs($hr)->withSession(['language' => 'ru'])
            ->post("/applications/{$guest->id}/action", ['action' => 'advance']);

        Notification::assertSentTo($talent, ApplicationStageChanged::class, function ($notification) use ($talent) {
            $this->assertSame('en', $talent->preferredLocale());

            return true;
        });
        Notification::assertSentOnDemand(ApplicationStageChanged::class, function ($notification) {
            $this->assertSame('en', $notification->locale);

            return true;
        });
    }

    public function test_real_send_renders_the_email_in_the_resolved_language_and_never_the_request_language(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, ['title' => 'Backend Engineer']);
        $hr = $this->makeHr($company);
        $roTalent = $this->makeCandidate();
        $roTalent->forceFill(['locale' => 'ro'])->save();
        $plainTalent = $this->makeCandidate();

        $apps = [
            'ro' => Application::create(['vacancy_id' => $vacancy->id, 'candidate_profile_id' => $roTalent->candidateProfile->id, 'stage' => 'applied']),
            'en' => Application::create(['vacancy_id' => $vacancy->id, 'candidate_profile_id' => $plainTalent->candidateProfile->id, 'stage' => 'applied']),
            'ru' => Application::create(['vacancy_id' => $vacancy->id, 'guest_name' => 'G', 'guest_email' => 'g@example.com', 'guest_resume_path' => 'x', 'stage' => 'applied', 'locale' => 'ru']),
        ];

        foreach ($apps as $application) {
            // HR browses in Russian for every one of them.
            $this->actingAs($hr)->withSession(['language' => 'ru'])
                ->post("/applications/{$application->id}/action", ['action' => 'advance']);
        }

        // The array mailer keeps every message that really went through the mail pipeline.
        $bySubject = collect(app('mailer')->getSymfonyTransport()->messages())
            ->map(fn ($sent) => $sent->getOriginalMessage()->getSubject())
            ->all();

        sort($bySubject);
        $expected = [
            'Actualizare privind candidatura pentru Backend Engineer',
            'Update on your application for Backend Engineer',
            'Обновление по вашему отклику на Backend Engineer',
        ];
        sort($expected);
        $this->assertSame($expected, $bySubject);
    }
}

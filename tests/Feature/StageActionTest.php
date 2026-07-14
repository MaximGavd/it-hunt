<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\ApplicationStageEvent;
use App\Models\AuditLog;
use App\Models\Notification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 001 T029 (FR-025/FR-026): one-click stage actions record an event,
 * notify registered candidates via the respectful company template, and audit.
 */
class StageActionTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private function makeApplication($vacancy, bool $guest = false): Application
    {
        if ($guest) {
            return Application::create([
                'vacancy_id' => $vacancy->id,
                'guest_name' => 'Guest Dev',
                'guest_email' => 'guest@example.com',
                'guest_resume_path' => 'resumes/guests/fake.pdf',
                'stage' => 'applied',
            ]);
        }

        $candidate = $this->makeCandidate();

        return Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $candidate->candidateProfile->id,
            'stage' => 'applied',
        ]);
    }

    public function test_one_click_reject_notifies_candidate_and_audits(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);
        $application = $this->makeApplication($vacancy);

        $response = $this->actingAs($hr)
            ->post("/applications/{$application->id}/action", ['action' => 'reject']);

        $response->assertRedirect()->assertSessionHasNoErrors();

        $application->refresh();
        $this->assertSame('rejected', $application->stage);

        // Stage event recorded.
        $event = ApplicationStageEvent::firstOrFail();
        $this->assertSame('applied', $event->from_stage);
        $this->assertSame('rejected', $event->to_stage);
        $this->assertSame($hr->id, $event->actor_user_id);

        // Respectful default-template notification for the registered candidate (FR-026).
        $notification = Notification::firstOrFail();
        $this->assertSame($application->candidateProfile->user_id, $notification->user_id);
        $this->assertSame('application.reject', $notification->type);
        $this->assertStringContainsString('Thank you for your interest', $notification->data['message']);
        $this->assertStringContainsString($vacancy->title, $notification->data['vacancy']);

        // Audit trail (FR-044).
        $this->assertSame(1, AuditLog::where('action', 'application.reject')->count());
    }

    public function test_advance_moves_to_next_stage(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);
        $application = $this->makeApplication($vacancy);

        $this->actingAs($hr)->post("/applications/{$application->id}/action", ['action' => 'advance']);
        $this->assertSame('screening', $application->fresh()->stage);

        $this->actingAs($hr)->post("/applications/{$application->id}/action", ['action' => 'invite']);
        $this->assertSame('interview', $application->fresh()->stage);
    }

    public function test_guest_rejection_records_event_without_in_app_notification(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);
        $application = $this->makeApplication($vacancy, guest: true);

        $this->actingAs($hr)->post("/applications/{$application->id}/action", ['action' => 'reject']);

        $this->assertSame('rejected', $application->fresh()->stage);
        $this->assertSame(1, ApplicationStageEvent::count());
        $this->assertSame(0, Notification::count()); // guests have no account; email is a later task
    }

    public function test_outsider_cannot_action_applications(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $application = $this->makeApplication($vacancy);
        $outsider = $this->makeHr($this->makeCompany(name: 'Other'));

        $this->actingAs($outsider)
            ->post("/applications/{$application->id}/action", ['action' => 'reject'])
            ->assertForbidden();

        $this->assertSame('applied', $application->fresh()->stage);
    }

    public function test_hr_can_add_internal_note(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);
        $application = $this->makeApplication($vacancy);

        $this->actingAs($hr)
            ->post("/applications/{$application->id}/notes", ['body' => 'Strong React background.'])
            ->assertRedirect();

        $this->assertSame(1, $application->notes()->count());
        $this->assertSame('Strong React background.', $application->notes()->first()->body);
    }
}

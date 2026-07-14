<?php

namespace Tests\Feature;

use App\Models\Application;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 001 T018a (FR-007a): guests apply with email + resume, no account;
 * the application is recorded, scored from resume text, and duplicates by
 * guest email are blocked.
 */
class GuestApplyTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_guest_can_apply_with_email_and_resume(): void
    {
        Storage::fake('local');

        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);

        $response = $this->from('/jobs/'.$vacancy->slug)->post("/vacancies/{$vacancy->id}/apply", [
            'guest_name' => 'Guest Dev',
            'guest_email' => 'guest@example.com',
            'resume' => UploadedFile::fake()->create('resume.pdf', 100, 'application/pdf'),
            'cover_note' => 'React and TypeScript developer, 3 years experience.',
        ]);

        $response->assertRedirect('/jobs/'.$vacancy->slug)->assertSessionHasNoErrors();

        $application = Application::firstOrFail();
        $this->assertTrue($application->isGuest());
        $this->assertNull($application->candidate_profile_id);
        $this->assertSame('guest@example.com', $application->guest_email);
        Storage::assertExists($application->guest_resume_path);

        // Scored inline from guest text via the deterministic fallback (FR-046).
        $this->assertNotNull($application->ai_match_score);
        $this->assertNotNull($application->ai_category);
        $this->assertFalse($application->is_ai_scored);
    }

    public function test_duplicate_guest_email_is_blocked_per_vacancy(): void
    {
        Storage::fake('local');

        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);

        $payload = fn () => [
            'guest_name' => 'Guest Dev',
            'guest_email' => 'guest@example.com',
            'resume' => UploadedFile::fake()->create('resume.pdf', 100, 'application/pdf'),
        ];

        $this->post("/vacancies/{$vacancy->id}/apply", $payload());
        $second = $this->post("/vacancies/{$vacancy->id}/apply", $payload());

        $second->assertSessionHasErrors('guest_email');
        $this->assertSame(1, Application::count());
    }

    public function test_guest_resume_is_required(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);

        $response = $this->post("/vacancies/{$vacancy->id}/apply", [
            'guest_name' => 'Guest Dev',
            'guest_email' => 'guest@example.com',
        ]);

        $response->assertSessionHasErrors('resume');
        $this->assertSame(0, Application::count());
    }
}

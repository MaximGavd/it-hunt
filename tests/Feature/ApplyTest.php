<?php

namespace Tests\Feature;

use App\Models\Application;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 001 T018 (FR-007): registered candidate applies once; duplicates and
 * closed vacancies are blocked; the application is scored on submission (T026).
 */
class ApplyTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_registered_candidate_can_apply_and_gets_scored(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $candidate = $this->makeCandidate(['skills' => ['React', 'TypeScript'], 'technologies' => ['React']]);

        $response = $this->actingAs($candidate)
            ->from('/jobs/'.$vacancy->slug)
            ->post("/vacancies/{$vacancy->id}/apply", ['cover_note' => 'Excited to apply!']);

        $response->assertRedirect('/jobs/'.$vacancy->slug)->assertSessionHasNoErrors();

        $application = Application::firstOrFail();
        $this->assertSame($candidate->candidateProfile->id, $application->candidate_profile_id);
        $this->assertSame('applied', $application->stage);
        // Scored inline (sync queue): deterministic fallback, labeled non-AI (FR-046).
        $this->assertNotNull($application->ai_match_score);
        $this->assertNotNull($application->ai_category);
        $this->assertFalse($application->is_ai_scored);
    }

    public function test_duplicate_application_is_blocked(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $candidate = $this->makeCandidate();

        $this->actingAs($candidate)->post("/vacancies/{$vacancy->id}/apply");
        $second = $this->actingAs($candidate)->post("/vacancies/{$vacancy->id}/apply");

        $second->assertSessionHasErrors('apply');
        $this->assertSame(1, Application::count());
    }

    public function test_closed_vacancy_rejects_applications(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, ['status' => 'closed', 'closed_at' => now()]);
        $candidate = $this->makeCandidate();

        $response = $this->actingAs($candidate)->post("/vacancies/{$vacancy->id}/apply");

        $response->assertSessionHasErrors('apply');
        $this->assertSame(0, Application::count());
    }

    public function test_employer_accounts_cannot_apply(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);

        $response = $this->actingAs($hr)->post("/vacancies/{$vacancy->id}/apply");

        $response->assertSessionHasErrors('apply');
        $this->assertSame(0, Application::count());
    }
}

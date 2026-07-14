<?php

namespace Tests\Feature;

use App\Jobs\GenerateVacancyEmbedding;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 001 T027 (FR-021): publishing requires a verified company; members only.
 */
class VacancyPublishTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_unverified_company_cannot_publish(): void
    {
        $company = $this->makeCompany(verified: false);
        $vacancy = $this->makeVacancy($company, ['status' => 'draft', 'published_at' => null]);
        $hr = $this->makeHr($company);

        $this->actingAs($hr)
            ->post("/employer/vacancies/{$vacancy->id}/publish")
            ->assertForbidden();

        $this->assertSame('draft', $vacancy->fresh()->status);
    }

    public function test_verified_company_can_publish_and_embedding_job_dispatches(): void
    {
        Queue::fake();

        $company = $this->makeCompany(verified: true);
        $vacancy = $this->makeVacancy($company, ['status' => 'draft', 'published_at' => null]);
        $hr = $this->makeHr($company);

        $this->actingAs($hr)
            ->post("/employer/vacancies/{$vacancy->id}/publish")
            ->assertRedirect();

        $this->assertSame('published', $vacancy->fresh()->status);
        $this->assertNotNull($vacancy->fresh()->published_at);
        Queue::assertPushed(GenerateVacancyEmbedding::class);
    }

    public function test_non_member_cannot_manage_vacancy(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, ['status' => 'draft']);

        $otherCompany = $this->makeCompany(name: 'Other');
        $outsider = $this->makeHr($otherCompany);

        $this->actingAs($outsider)
            ->post("/employer/vacancies/{$vacancy->id}/publish")
            ->assertForbidden();
    }

    public function test_candidates_cannot_access_employer_area(): void
    {
        $candidate = $this->makeCandidate();

        $this->actingAs($candidate)
            ->get('/employer/vacancies')
            ->assertForbidden();
    }
}

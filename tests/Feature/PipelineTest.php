<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\CandidateProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 001 T028 (FR-023/FR-024): pipeline lists applicants with AI score and
 * category, sorted by score by default, filterable by category; members only.
 */
class PipelineTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private function seedApplicants($vacancy): void
    {
        foreach ([
            ['score' => 93, 'category' => 'excellent'],
            ['score' => 71, 'category' => 'good'],
            ['score' => 35, 'category' => 'not_suitable'],
        ] as $i => $data) {
            $user = User::factory()->create(['role' => 'candidate']);
            $profile = CandidateProfile::create(['user_id' => $user->id, 'headline' => "Dev {$i}"]);

            Application::create([
                'vacancy_id' => $vacancy->id,
                'candidate_profile_id' => $profile->id,
                'stage' => 'applied',
                'ai_match_score' => $data['score'],
                'ai_category' => $data['category'],
                'ai_factors' => ['skills' => 0.9],
                'ai_scored_at' => now(),
                'is_ai_scored' => false,
            ]);
        }
    }

    public function test_pipeline_lists_applicants_with_scores_sorted_desc(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);
        $this->seedApplicants($vacancy);

        $response = $this->actingAs($hr)->get("/employer/vacancies/{$vacancy->id}/pipeline");

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('hr/pipeline')
            ->has('applicants', 3)
            ->where('applicants.0.ai_match_score', 93)
            ->where('applicants.0.ai_category', 'excellent')
            ->where('applicants.2.ai_match_score', 35)
            ->where('meta.total', 3)
            ->has('analytics.funnel')
        );
    }

    public function test_category_filter_reduces_list(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);
        $this->seedApplicants($vacancy);

        $response = $this->actingAs($hr)
            ->get("/employer/vacancies/{$vacancy->id}/pipeline?category[]=excellent&category[]=good");

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->has('applicants', 2)
        );
    }

    public function test_non_member_cannot_view_pipeline(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $outsider = $this->makeHr($this->makeCompany(name: 'Other'));

        $this->actingAs($outsider)
            ->get("/employer/vacancies/{$vacancy->id}/pipeline")
            ->assertForbidden();
    }
}

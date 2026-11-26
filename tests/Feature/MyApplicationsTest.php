<?php

namespace Tests\Feature;

use App\Models\Application;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

class MyApplicationsTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_each_row_carries_the_candidates_own_stored_match_score_or_null(): void
    {
        $company = $this->makeCompany();
        $scored = $this->makeVacancy($company, ['title' => 'Scored']);
        $unscored = $this->makeVacancy($company, ['title' => 'Unscored']);
        $candidate = $this->makeCandidate();
        $profileId = $candidate->candidateProfile->id;

        Application::create(['vacancy_id' => $scored->id, 'candidate_profile_id' => $profileId, 'stage' => 'applied', 'ai_match_score' => 87]);
        Application::create(['vacancy_id' => $unscored->id, 'candidate_profile_id' => $profileId, 'stage' => 'rejected']);

        $this->actingAs($candidate)->get('/applications')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('candidate/applications')
                ->has('applications', 2)
                ->where('applications', fn ($rows) => collect($rows)->pluck('ai_match_score', 'vacancy.title')->all() === ['Scored' => 87, 'Unscored' => null])
                ->has('applications.0', fn (Assert $row) => $row
                    ->hasAll(['id', 'stage', 'applied_at', 'ai_match_score', 'vacancy'])
                    ->has('vacancy', fn (Assert $v) => $v->hasAll(['slug', 'title', 'status', 'company']))));
    }

    public function test_another_candidates_applications_are_not_listed(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $mine = $this->makeCandidate();
        $other = $this->makeCandidate();

        Application::create(['vacancy_id' => $vacancy->id, 'candidate_profile_id' => $other->candidateProfile->id, 'stage' => 'applied', 'ai_match_score' => 55]);

        $this->actingAs($mine)->get('/applications')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('applications', 0));
    }
}

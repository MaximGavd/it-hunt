<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get('/dashboard')->assertRedirect('/login');
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $this->actingAs($user = User::factory()->create());

        $this->get('/dashboard')->assertOk();
    }

    public function test_a_candidate_with_a_profile_gets_top_matches_stage_counts_and_two_updates(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['title' => 'Weak', 'required_skills' => ['Cobol'], 'technologies' => ['Cobol']]);
        $best = $this->makeVacancy($company, ['title' => 'Best', 'required_skills' => ['React', 'TypeScript'], 'technologies' => ['React']]);
        $this->makeVacancy($company, ['title' => 'Middle', 'required_skills' => ['React', 'GraphQL'], 'technologies' => ['React']]);
        $this->makeVacancy($company, ['title' => 'Fourth', 'required_skills' => ['Fortran'], 'technologies' => ['Fortran']]);

        $candidate = $this->makeCandidate(['skills' => ['React', 'TypeScript'], 'technologies' => ['React']]);
        $profileId = $candidate->candidateProfile->id;

        // One application per vacancy per candidate, so each stage gets its own vacancy.
        foreach (['applied', 'applied', 'interview', 'rejected'] as $stage) {
            $target = $this->makeVacancy($company, ['title' => "Applied-{$stage}", 'status' => 'closed']);
            Application::create(['vacancy_id' => $target->id, 'candidate_profile_id' => $profileId, 'stage' => $stage]);
        }
        // Another candidate's application must not be counted.
        $other = $this->makeCandidate();
        Application::create(['vacancy_id' => $best->id, 'candidate_profile_id' => $other->candidateProfile->id, 'stage' => 'offer']);

        foreach ([3, 2, 1] as $daysAgo) {
            $candidate->appNotifications()->create([
                'type' => 'stage_changed',
                'data' => ['vacancy' => "V{$daysAgo}", 'company' => 'Acme', 'message' => 'Hello'],
            ])->forceFill(['created_at' => now()->subDays($daysAgo)])->save();
        }

        $this->actingAs($candidate)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('hasProfile', true)
                ->has('topMatches', 3)
                ->where('topMatches.0.title', 'Best')
                ->where('topMatches.1.title', 'Middle')
                ->has('topMatches.0.match', fn (Assert $match) => $match
                    ->has('score')
                    ->has('reason')
                    ->etc())
                ->has('topMatches.0.salary')
                ->where('applicationCounts', [
                    'applied' => 2,
                    'screening' => 0,
                    'interview' => 1,
                    'offer' => 0,
                    'hired' => 0,
                    'rejected' => 1,
                ])
                ->has('updates', 2)
                ->where('updates.0.data.vacancy', 'V1')
                ->where('updates.1.data.vacancy', 'V2')
                ->has('updates.0.type')
                ->has('updates.0.created_at'));
    }

    public function test_a_candidate_without_a_profile_gets_empty_props(): void
    {
        $this->makeVacancy($this->makeCompany());
        $user = User::factory()->create(['role' => 'candidate']);

        $this->actingAs($user)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('hasProfile', false)
                ->where('topMatches', [])
                ->where('applicationCounts', [
                    'applied' => 0,
                    'screening' => 0,
                    'interview' => 0,
                    'offer' => 0,
                    'hired' => 0,
                    'rejected' => 0,
                ])
                ->where('updates', []));
    }

    public function test_employers_and_hr_keep_the_hub_without_candidate_props(): void
    {
        $company = $this->makeCompany();

        foreach ([User::factory()->create(['role' => 'employer']), $this->makeHr($company)] as $user) {
            $this->actingAs($user)->get('/dashboard')
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('dashboard')
                    ->missing('topMatches')
                    ->missing('applicationCounts')
                    ->missing('updates'));
        }
    }
}

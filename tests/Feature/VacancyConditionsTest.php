<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 028 phase 3 (AC-4, AC-5): the vacancy page separates what matches the signed-in candidate's saved
 * profile from what differs and from what needs clarification, and never sends candidate-derived data
 * to a guest or an employer.
 */
class VacancyConditionsTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    /** @return array<string, array<string, mixed>> the conditions prop, keyed by condition id */
    private function conditionsFor(User $user, string $slug): array
    {
        $byId = [];
        $this->actingAs($user)->get('/jobs/'.$slug)->assertOk()->assertInertia(function (Assert $page) use (&$byId) {
            $props = $page->toArray()['props']['conditions'];
            foreach ($props as $status => $items) {
                foreach ($items as $item) {
                    $this->assertSame($status, $item['status']);
                    $byId[$item['id']] = $item;
                }
            }
        });

        return $byId;
    }

    public function test_known_compatible_terms_are_matched(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), [
            'work_type' => 'hybrid',
            'office_days' => 2,
            'team_languages' => ['English', 'Romanian'],
            'interview_languages' => ['english'],
        ]);
        $candidate = $this->makeCandidate(['work_types' => ['remote', 'hybrid'], 'languages' => ['English']]);

        $conditions = $this->conditionsFor($candidate, $vacancy->slug);

        foreach (['work_type', 'office_days', 'team_languages', 'interview_languages'] as $id) {
            $this->assertSame('matched', $conditions[$id]['status'], $id);
        }
        $this->assertSame('hybrid', $conditions['work_type']['vacancy']);
        $this->assertSame(['remote', 'hybrid'], $conditions['work_type']['profile']);
        $this->assertSame(2, $conditions['office_days']['vacancy']);
    }

    public function test_known_incompatible_terms_are_mismatched_not_clarification(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), [
            'work_type' => 'office',
            'office_days' => 5,
            'team_languages' => ['German'],
            'interview_languages' => ['German'],
        ]);
        $candidate = $this->makeCandidate(['work_types' => ['remote'], 'languages' => ['English']]);

        $conditions = $this->conditionsFor($candidate, $vacancy->slug);

        foreach (['work_type', 'office_days', 'team_languages', 'interview_languages'] as $id) {
            $this->assertSame('mismatched', $conditions[$id]['status'], $id);
            $this->assertNull($conditions[$id]['reason'], $id);
        }
    }

    public function test_zero_office_days_matches_remote_and_differs_for_office_only(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), ['office_days' => 0]);

        $remote = $this->conditionsFor($this->makeCandidate(['work_types' => ['remote']]), $vacancy->slug);
        $office = $this->conditionsFor($this->makeCandidate(['work_types' => ['office']]), $vacancy->slug);

        $this->assertSame('matched', $remote['office_days']['status'], 'zero is a known value');
        $this->assertSame('mismatched', $office['office_days']['status']);
    }

    public function test_terms_the_vacancy_leaves_open_need_clarification(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany());
        $candidate = $this->makeCandidate(['work_types' => ['remote']]);

        $conditions = $this->conditionsFor($candidate, $vacancy->slug);

        foreach (['work_type', 'office_days', 'work_from_moldova', 'team_languages', 'interview_languages', 'salary'] as $id) {
            $this->assertSame('clarify', $conditions[$id]['status'], $id);
            $this->assertSame('vacancy_unstated', $conditions[$id]['reason'], $id);
        }
    }

    public function test_values_the_profile_has_not_saved_need_clarification_never_a_match(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), [
            'work_type' => 'remote',
            'office_days' => 0,
            'team_languages' => ['English'],
            'interview_languages' => ['English'],
        ]);
        $candidate = $this->makeCandidate(['work_types' => null, 'languages' => []]);

        $conditions = $this->conditionsFor($candidate, $vacancy->slug);

        foreach (['work_type', 'office_days', 'team_languages', 'interview_languages'] as $id) {
            $this->assertSame('clarify', $conditions[$id]['status'], $id);
            $this->assertSame('profile_unstated', $conditions[$id]['reason'], $id);
        }
    }

    public function test_moldova_eligibility_and_salary_are_never_decided_from_the_profile(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), [
            'work_from_moldova' => true,
            'salary_min' => 2000,
            'salary_max' => 3000,
            'currency' => 'EUR',
        ]);
        $candidate = $this->makeCandidate(['salary_min' => 2500, 'salary_max' => 2800, 'preferred_locations' => ['Chisinau']]);

        $conditions = $this->conditionsFor($candidate, $vacancy->slug);

        $this->assertSame('clarify', $conditions['work_from_moldova']['status']);
        $this->assertSame('profile_unknown', $conditions['work_from_moldova']['reason']);
        $this->assertTrue($conditions['work_from_moldova']['vacancy']);
        $this->assertSame('clarify', $conditions['salary']['status']);
        $this->assertSame('profile_unknown', $conditions['salary']['reason']);
        $this->assertNull($conditions['salary']['profile'], 'the saved expectation figures are not echoed');

        $without = $this->conditionsFor($this->makeCandidate(), $vacancy->slug);
        $this->assertSame('profile_unstated', $without['salary']['reason']);
    }

    public function test_a_guest_gets_no_conditions_and_no_candidate_data(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), ['work_type' => 'remote', 'team_languages' => ['English']]);
        $this->makeCandidate(['headline' => 'Secret Headline', 'work_types' => ['remote'], 'languages' => ['Klingon']]);

        $response = $this->get('/jobs/'.$vacancy->slug)->assertOk();

        $response->assertInertia(fn (Assert $page) => $page
            ->component('vacancy')
            ->where('conditions', null)
            ->where('match', null)
        );
        $this->assertStringNotContainsString('Klingon', $response->getContent());
        $this->assertStringNotContainsString('Secret Headline', $response->getContent());
    }

    public function test_an_employer_and_a_candidate_without_a_profile_get_no_conditions(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, ['work_type' => 'remote']);
        $employer = $this->makeHr($company);
        $bare = User::factory()->create(['role' => 'candidate']);

        foreach ([$employer, $bare] as $user) {
            $this->actingAs($user)->get('/jobs/'.$vacancy->slug)->assertOk()->assertInertia(fn (Assert $page) => $page
                ->where('conditions', null)
            );
        }
    }

    public function test_conditions_follow_the_candidates_own_profile_only(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), ['team_languages' => ['Romanian']]);
        $romanian = $this->makeCandidate(['languages' => ['Romanian']]);
        $english = $this->makeCandidate(['languages' => ['English']]);

        $this->assertSame('matched', $this->conditionsFor($romanian, $vacancy->slug)['team_languages']['status']);
        $this->assertSame('mismatched', $this->conditionsFor($english, $vacancy->slug)['team_languages']['status']);
    }

    public function test_a_closed_vacancy_still_shows_conditions_and_the_page_loads(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), ['status' => 'closed', 'work_type' => 'remote']);
        $candidate = $this->makeCandidate(['work_types' => ['remote']]);

        $this->assertSame('matched', $this->conditionsFor($candidate, $vacancy->slug)['work_type']['status']);
    }
}

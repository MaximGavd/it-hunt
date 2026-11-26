<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\CandidateProfile;
use App\Models\User;
use App\Models\Vacancy;
use App\Services\Ai\AiMatchingService;
use App\Services\Ai\FallbackMatcher;
use App\Services\Ai\MatchResult;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 009 (FR-803, FR-804, FR-807, NFR-801): `/jobs` and `/jobs/{slug}` carry a
 * `match` for a signed-in candidate with a profile, and `null` for everyone else.
 */
class MatchPropsTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private const MATCH_KEYS = ['score', 'category', 'factors', 'reason', 'matched', 'missing', 'is_ai', 'strong', 'gap'];

    public function test_search_results_carry_a_match_for_a_candidate_with_a_profile(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['title' => 'Frontend Engineer']);
        $this->makeVacancy($company, [
            'title' => 'Full-stack Engineer',
            'required_skills' => ['React', 'TypeScript', 'GraphQL'],
        ]);
        $candidate = $this->makeCandidate(['skills' => ['React', 'TypeScript']]);

        $response = $this->actingAs($candidate)->get('/jobs');

        $response->assertOk();
        $results = $response->inertiaPage()['props']['results'];
        $this->assertCount(2, $results);

        foreach ($results as $card) {
            $this->assertIsArray($card['match']);
            foreach (self::MATCH_KEYS as $key) {
                $this->assertArrayHasKey($key, $card['match']);
            }
            $this->assertGreaterThanOrEqual(0, $card['match']['score']);
            $this->assertLessThanOrEqual(100, $card['match']['score']);
            $this->assertFalse($card['match']['is_ai']);
            $this->assertNotSame('', $card['match']['reason']);
        }

        $fullStack = collect($results)->firstWhere('title', 'Full-stack Engineer');
        $this->assertSame(['React', 'TypeScript', 'English'], $fullStack['match']['matched']);
        $this->assertSame(['GraphQL'], $fullStack['match']['missing']);
        $this->assertSame('GraphQL', $fullStack['match']['gap']);
        $this->assertStringContainsString('GraphQL', $fullStack['match']['reason']);
    }

    public function test_search_results_have_null_match_for_a_guest(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company);
        $this->makeVacancy($company);

        $response = $this->get('/jobs');

        $response->assertOk();
        $results = $response->inertiaPage()['props']['results'];
        $this->assertCount(2, $results);
        foreach ($results as $card) {
            $this->assertArrayHasKey('match', $card);
            $this->assertNull($card['match']);
        }
    }

    public function test_search_results_have_null_match_for_an_employer(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company);
        $hr = $this->makeHr($company);

        $results = $this->actingAs($hr)->get('/jobs')->assertOk()->inertiaPage()['props']['results'];

        $this->assertCount(1, $results);
        $this->assertNull($results[0]['match']);
    }

    public function test_search_results_have_null_match_for_a_candidate_without_a_profile(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company);
        $user = User::factory()->create(['role' => 'candidate']);

        $results = $this->actingAs($user)->get('/jobs')->assertOk()->inertiaPage()['props']['results'];

        $this->assertCount(1, $results);
        $this->assertNull($results[0]['match']);
    }

    public function test_search_cards_carry_the_company_verified_flag(): void
    {
        $this->makeVacancy($this->makeCompany(true, 'Verified Co'), ['title' => 'Verified Job']);
        $this->makeVacancy($this->makeCompany(false, 'Pending Co'), ['title' => 'Pending Job']);

        $results = collect($this->get('/jobs')->assertOk()->inertiaPage()['props']['results'])->keyBy('title');

        $this->assertTrue($results['Verified Job']['company']['verified']);
        $this->assertFalse($results['Pending Job']['company']['verified']);
    }

    public function test_search_has_matching_on_for_a_candidate_with_a_profile(): void
    {
        $this->makeVacancy($this->makeCompany());
        $candidate = $this->makeCandidate([
            'seniority' => 'senior',
            'skills' => ['React', 'TypeScript'],
            'technologies' => ['React', 'Next.js'],
            'languages' => ['English', 'Romanian'],
            'work_types' => ['remote', 'hybrid'],
        ]);

        $matchingOn = $this->actingAs($candidate)->get('/jobs')->assertOk()->inertiaPage()['props']['matching_on'];

        $this->assertSame('senior', $matchingOn['seniority']);
        $this->assertSame(['React', 'TypeScript', 'Next.js'], $matchingOn['skills']);
        $this->assertSame(['English', 'Romanian'], $matchingOn['languages']);
        $this->assertSame([], $matchingOn['gaps']);
    }

    /** SC-905 (FR-905) */
    public function test_matching_on_carries_work_types_and_no_work_type_key(): void
    {
        $this->makeVacancy($this->makeCompany());
        $candidate = $this->makeCandidate(['work_type' => 'office', 'work_types' => ['remote', 'hybrid']]);

        $matchingOn = $this->actingAs($candidate)->get('/jobs')->assertOk()->inertiaPage()['props']['matching_on'];

        $this->assertSame(['remote', 'hybrid'], $matchingOn['work_types']);
        $this->assertArrayNotHasKey('work_type', $matchingOn);
    }

    /** SC-905 (FR-905): a profile with no work types carries an empty array, never null. */
    public function test_matching_on_work_types_is_an_empty_array_when_none_are_set(): void
    {
        $this->makeVacancy($this->makeCompany());
        $candidate = $this->makeCandidate();

        $matchingOn = $this->actingAs($candidate)->get('/jobs')->assertOk()->inertiaPage()['props']['matching_on'];

        $this->assertSame([], $matchingOn['work_types']);
        $this->assertArrayNotHasKey('work_type', $matchingOn);
    }

    public function test_matching_on_lists_the_profile_gaps(): void
    {
        $this->makeVacancy($this->makeCompany());
        $candidate = $this->makeCandidate(['seniority' => null, 'skills' => [], 'technologies' => [], 'languages' => []]);

        $matchingOn = $this->actingAs($candidate)->get('/jobs')->assertOk()->inertiaPage()['props']['matching_on'];

        $this->assertSame([], $matchingOn['skills']);
        $this->assertSame(['skills', 'seniority', 'languages'], $matchingOn['gaps']);
    }

    public function test_matching_on_is_null_for_a_guest_an_employer_and_a_candidate_without_a_profile(): void
    {
        $this->makeVacancy($this->makeCompany());

        $this->assertNull($this->get('/jobs')->assertOk()->inertiaPage()['props']['matching_on']);
        $this->assertNull($this->actingAs(User::factory()->create(['role' => 'employer']))->get('/jobs')->inertiaPage()['props']['matching_on']);
        $this->assertNull($this->actingAs(User::factory()->create(['role' => 'candidate']))->get('/jobs')->inertiaPage()['props']['matching_on']);
    }

    public function test_search_scores_only_the_page_without_extra_queries_per_result(): void
    {
        $company = $this->makeCompany();
        for ($i = 0; $i < 25; $i++) {
            $this->makeVacancy($company);
        }
        $candidate = $this->makeCandidate();

        $matcher = new class extends FallbackMatcher
        {
            public int $calls = 0;

            public function score(Vacancy $vacancy, CandidateProfile $profile): MatchResult
            {
                $this->calls++;

                return parent::score($vacancy, $profile);
            }
        };
        $this->app->instance(AiMatchingService::class, $matcher);

        $this->actingAs($candidate)->get('/jobs')->assertOk(); // warm up session and auth queries

        $matcher->calls = 0;
        DB::enableQueryLog();
        $response = $this->actingAs($candidate)->get('/jobs');
        $queries = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertCount(20, $response->inertiaPage()['props']['results']);
        $this->assertSame(20, $matcher->calls);

        // The same page for a guest is the baseline: scoring may add a fixed
        // number of queries, never one per result.
        $matcher->calls = 0;
        auth()->logout();
        DB::enableQueryLog();
        $this->get('/jobs')->assertOk();
        $guestQueries = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertLessThanOrEqual($guestQueries + 4, $queries);
    }

    public function test_vacancy_page_carries_a_match_for_a_candidate_with_a_profile(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, ['required_skills' => ['React', 'TypeScript', 'GraphQL']]);
        $candidate = $this->makeCandidate(['skills' => ['React', 'TypeScript']]);

        $this->actingAs($candidate)->get("/jobs/{$vacancy->slug}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('vacancy')
                ->has('match', fn (Assert $match) => $match
                    ->hasAll(self::MATCH_KEYS)
                    ->where('matched', ['React', 'TypeScript', 'English'])
                    ->where('missing', ['GraphQL'])
                    ->where('is_ai', false)
                    ->etc()
                )
            );
    }

    public function test_vacancy_page_has_null_match_for_a_guest(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);

        $this->get("/jobs/{$vacancy->slug}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('vacancy')->where('match', null));
    }

    public function test_vacancy_page_has_null_match_for_an_employer_and_for_a_candidate_without_a_profile(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);

        $this->actingAs($this->makeHr($company))->get("/jobs/{$vacancy->slug}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('match', null));

        $this->actingAs(User::factory()->create(['role' => 'candidate']))->get("/jobs/{$vacancy->slug}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('match', null));
    }

    public function test_a_matcher_that_throws_gives_a_null_match_and_a_normal_search_page(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company);
        $this->makeVacancy($company);
        $candidate = $this->makeCandidate();
        $this->app->instance(AiMatchingService::class, $this->throwingMatcher());
        Log::spy();

        $response = $this->actingAs($candidate)->get('/jobs');

        $response->assertOk();
        $results = $response->inertiaPage()['props']['results'];
        $this->assertCount(2, $results);
        foreach ($results as $card) {
            $this->assertNull($card['match']);
        }
        Log::shouldHaveReceived('error')->atLeast()->once();
    }

    public function test_a_matcher_that_throws_gives_a_null_match_and_a_normal_vacancy_page(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $candidate = $this->makeCandidate();
        $this->app->instance(AiMatchingService::class, $this->throwingMatcher());
        Log::spy();

        $this->actingAs($candidate)->get("/jobs/{$vacancy->slug}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('vacancy')
                ->where('match', null)
                ->where('canApply', true)
            );

        Log::shouldHaveReceived('error')->atLeast()->once();
    }

    /** SC-806 */
    public function test_pipeline_applicants_carry_a_reason_and_no_matcher_runs(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $hr = $this->makeHr($company);

        $this->makeApplication($vacancy, [
            'ai_match_score' => 62,
            'ai_category' => 'potential',
            'ai_factors' => ['skills' => 0.9, 'stack' => 0.8, 'languages' => 0.1, 'seniority' => 0.5],
            'is_ai_scored' => false,
        ]);
        $this->makeApplication($vacancy, [
            'ai_match_score' => 80,
            'ai_category' => 'strong',
            'ai_factors' => ['skills' => 1.0, 'stack' => 0.2, 'languages' => 0.6, 'seniority' => 0.5],
            'is_ai_scored' => true,
        ]);
        $this->makeApplication($vacancy, []); // not scored yet: no factors stored

        $matcher = new class extends FallbackMatcher
        {
            public int $calls = 0;

            public function score(Vacancy $vacancy, CandidateProfile $profile): MatchResult
            {
                $this->calls++;

                return parent::score($vacancy, $profile);
            }

            public function scoreText(Vacancy $vacancy, string $text): MatchResult
            {
                $this->calls++;

                return parent::scoreText($vacancy, $text);
            }
        };
        $this->app->instance(AiMatchingService::class, $matcher);

        $response = $this->actingAs($hr)->get("/employer/vacancies/{$vacancy->id}/pipeline");

        $response->assertOk();
        $applicants = collect($response->inertiaPage()['props']['applicants']);
        $this->assertCount(3, $applicants);
        foreach ($applicants as $applicant) {
            $this->assertIsString($applicant['reason']);
            $this->assertNotSame('', $applicant['reason']);
        }
        $this->assertSame(0, $matcher->calls);

        $keyword = $applicants->firstWhere('ai_match_score', 62);
        $this->assertStringContainsString('Keyword', $keyword['reason']);
        $this->assertStringContainsString('skills', $keyword['reason']);
        $this->assertStringContainsString('languages', $keyword['reason']);
        $this->assertSame(['skills', 'stack'], $keyword['reason_parts']['strong']);
        $this->assertSame('languages', $keyword['reason_parts']['gap']);
        $this->assertSame(62, $keyword['ai_match_score']); // stored score is untouched

        $ai = $applicants->firstWhere('ai_match_score', 80);
        $this->assertStringNotContainsString('Keyword', $ai['reason']);
        $this->assertSame('stack', $ai['reason_parts']['gap']);
    }

    private function makeApplication(Vacancy $vacancy, array $attributes): Application
    {
        $user = User::factory()->create(['role' => 'candidate']);
        $profile = CandidateProfile::create(['user_id' => $user->id, 'headline' => 'Dev']);

        return Application::create(array_merge([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $profile->id,
            'stage' => 'applied',
        ], $attributes));
    }

    private function throwingMatcher(): AiMatchingService
    {
        return new class extends FallbackMatcher
        {
            public function score(Vacancy $vacancy, CandidateProfile $profile): MatchResult
            {
                throw new RuntimeException('matcher down');
            }
        };
    }
}

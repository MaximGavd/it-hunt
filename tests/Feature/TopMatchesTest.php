<?php

namespace Tests\Feature;

use App\Models\CandidateProfile;
use App\Models\Vacancy;
use App\Services\Ai\AiMatchingService;
use App\Services\Ai\FallbackMatcher;
use App\Services\Ai\MatchResult;
use App\Services\Ai\TopMatches;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 009 (FR-805, SC-805): the best three published vacancies for a profile,
 * ranked by score then newest, scoring at most 500 candidates.
 */
class TopMatchesTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private function countingMatcher(): AiMatchingService
    {
        return new class extends FallbackMatcher
        {
            public int $calls = 0;

            public function score(Vacancy $vacancy, CandidateProfile $profile): MatchResult
            {
                $this->calls++;

                return parent::score($vacancy, $profile);
            }
        };
    }

    public function test_returns_at_most_three_sorted_by_score_and_scores_at_most_500(): void
    {
        $company = $this->makeCompany();
        $now = now();

        // 600 published vacancies: more than the 500-candidate bound.
        $rows = [];
        for ($i = 0; $i < 600; $i++) {
            $rows[] = [
                'company_id' => $company->id,
                'slug' => "filler-{$i}",
                'title' => "Filler {$i}",
                'description' => 'Filler',
                'required_skills' => json_encode(['Cobol', 'Fortran']),
                'technologies' => json_encode(['Cobol']),
                'seniority' => 'mid',
                'languages' => json_encode(['English']),
                'status' => 'published',
                'published_at' => $now->copy()->subMinutes($i),
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }
        foreach (array_chunk($rows, 100) as $chunk) {
            DB::table('vacancies')->insert($chunk);
        }

        $profile = $this->makeCandidate(['skills' => ['React', 'TypeScript'], 'technologies' => ['React']])->candidateProfile;
        $matcher = $this->countingMatcher();

        $top = (new TopMatches($matcher))->for($profile);

        $this->assertLessThanOrEqual(3, $top->count());
        $this->assertLessThanOrEqual(500, $matcher->calls);
        $this->assertGreaterThan(0, $matcher->calls);

        $scores = $top->map(fn (array $row) => $row['match']->score)->all();
        $sorted = $scores;
        rsort($sorted);
        $this->assertSame($sorted, $scores);
    }

    public function test_ranks_by_score_and_returns_vacancy_with_its_match(): void
    {
        $company = $this->makeCompany();
        $weak = $this->makeVacancy($company, ['title' => 'Weak', 'required_skills' => ['Cobol'], 'technologies' => ['Cobol']]);
        $best = $this->makeVacancy($company, ['title' => 'Best', 'required_skills' => ['React', 'TypeScript'], 'technologies' => ['React']]);
        $middle = $this->makeVacancy($company, ['title' => 'Middle', 'required_skills' => ['React', 'GraphQL'], 'technologies' => ['React']]);
        $draft = $this->makeVacancy($company, [
            'title' => 'Draft',
            'status' => 'draft',
            'published_at' => null,
            'required_skills' => ['React', 'TypeScript'],
        ]);
        $this->makeVacancy($company, ['title' => 'Fourth', 'required_skills' => ['Fortran'], 'technologies' => ['Fortran'], 'seniority' => 'lead']);

        $profile = $this->makeCandidate(['skills' => ['React', 'TypeScript'], 'technologies' => ['React']])->candidateProfile;

        $top = (new TopMatches(new FallbackMatcher))->for($profile);

        $this->assertCount(3, $top);
        $this->assertSame(['Best', 'Middle', 'Weak'], $top->map(fn (array $row) => $row['vacancy']->title)->all());
        $this->assertContainsOnlyInstancesOf(Vacancy::class, $top->pluck('vacancy')->all());
        $this->assertContainsOnlyInstancesOf(MatchResult::class, $top->pluck('match')->all());
        $this->assertNotContains($draft->id, $top->pluck('vacancy.id')->all());
    }

    public function test_equal_scores_are_ordered_newest_first(): void
    {
        $company = $this->makeCompany();
        $old = $this->makeVacancy($company, ['title' => 'Old', 'published_at' => now()->subDays(3)]);
        $new = $this->makeVacancy($company, ['title' => 'New', 'published_at' => now()->subDay()]);
        $mid = $this->makeVacancy($company, ['title' => 'Mid', 'published_at' => now()->subDays(2)]);

        $profile = $this->makeCandidate()->candidateProfile;

        $top = (new TopMatches(new FallbackMatcher))->for($profile);

        $this->assertSame(['New', 'Mid', 'Old'], $top->map(fn (array $row) => $row['vacancy']->title)->all());
    }

    public function test_a_vacancy_the_matcher_cannot_score_is_skipped(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['title' => 'Fine']);
        $profile = $this->makeCandidate()->candidateProfile;

        $matcher = new class extends FallbackMatcher
        {
            public function score(Vacancy $vacancy, CandidateProfile $profile): MatchResult
            {
                throw new \RuntimeException('down');
            }
        };

        $this->assertCount(0, (new TopMatches($matcher))->for($profile));
    }

    public function test_is_resolvable_from_the_container(): void
    {
        $this->assertInstanceOf(TopMatches::class, app(TopMatches::class));
    }
}

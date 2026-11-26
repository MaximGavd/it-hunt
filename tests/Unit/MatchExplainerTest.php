<?php

namespace Tests\Unit;

use App\Models\CandidateProfile;
use App\Models\Vacancy;
use App\Services\Ai\FallbackMatcher;
use App\Services\Ai\MatchExplainer;
use PHPUnit\Framework\TestCase;

/**
 * Spec 009 FR-801/FR-802: every score carries a reason and the have-or-lack lists.
 */
class MatchExplainerTest extends TestCase
{
    private function vacancy(array $attributes = []): Vacancy
    {
        return (new Vacancy)->forceFill(array_merge([
            'required_skills' => ['React', 'TypeScript', 'GraphQL'],
            'technologies' => [],
            'languages' => [],
            'seniority' => 'mid',
        ], $attributes));
    }

    private function profile(array $attributes = []): CandidateProfile
    {
        return (new CandidateProfile)->forceFill(array_merge([
            'skills' => ['React', 'TypeScript'],
            'technologies' => [],
            'languages' => [],
            'seniority' => 'mid',
        ], $attributes));
    }

    /** SC-801 */
    public function test_react_typescript_profile_against_graphql_vacancy_splits_matched_and_missing(): void
    {
        $result = (new FallbackMatcher)->score($this->vacancy(), $this->profile());

        $this->assertSame(['React', 'TypeScript'], $result->matched);
        $this->assertSame(['GraphQL'], $result->missing);
        $this->assertStringContainsString('GraphQL', $result->reason);
        $this->assertSame(['React', 'TypeScript'], $result->reasonParts['strong']);
        $this->assertSame('GraphQL', $result->reasonParts['gap']);
    }

    /** SC-801: matching is case-insensitive but keeps the vacancy's spelling. */
    public function test_matching_ignores_case_and_keeps_the_vacancy_spelling(): void
    {
        $result = (new FallbackMatcher)->score(
            $this->vacancy(),
            $this->profile(['skills' => [' react ', 'TYPESCRIPT']]),
        );

        $this->assertSame(['React', 'TypeScript'], $result->matched);
        $this->assertSame(['GraphQL'], $result->missing);
    }

    /** FR-801: skills, stack items and languages all take part, in that order. */
    public function test_lists_cover_skills_stack_and_languages(): void
    {
        $result = (new FallbackMatcher)->score(
            $this->vacancy([
                'required_skills' => ['Testing'],
                'technologies' => ['Laravel', 'Redis'],
                'languages' => ['English', 'Romanian'],
            ]),
            $this->profile([
                'skills' => ['Testing'],
                'technologies' => ['Laravel'],
                'languages' => ['Romanian'],
            ]),
        );

        $this->assertSame(['Testing', 'Laravel', 'Romanian'], $result->matched);
        $this->assertSame(['Redis', 'English'], $result->missing);
    }

    /** FR-801: scoreText fills the same lists from raw resume text. */
    public function test_score_text_fills_matched_and_missing(): void
    {
        $result = (new FallbackMatcher)->scoreText(
            $this->vacancy(),
            'Frontend developer, five years of react and typescript.',
        );

        $this->assertSame(['React', 'TypeScript'], $result->matched);
        $this->assertSame(['GraphQL'], $result->missing);
        $this->assertStringContainsString('GraphQL', $result->reason);
    }

    /** FR-802: at most two strongest matches are named, however many matched. */
    public function test_reason_names_at_most_two_matches(): void
    {
        $result = (new FallbackMatcher)->score(
            $this->vacancy(['required_skills' => ['PHP', 'Laravel', 'MySQL', 'Docker']]),
            $this->profile(['skills' => ['PHP', 'Laravel', 'MySQL']]),
        );

        $this->assertSame(['PHP', 'Laravel'], $result->reasonParts['strong']);
        $this->assertStringNotContainsString('MySQL', $result->reason);
        $this->assertStringContainsString('Docker', $result->reason);
    }

    public function test_reason_without_a_gap_names_only_matches(): void
    {
        $result = (new FallbackMatcher)->score(
            $this->vacancy(['required_skills' => ['React']]),
            $this->profile(),
        );

        $this->assertSame([], $result->missing);
        $this->assertNull($result->reasonParts['gap']);
        $this->assertStringContainsString('React', $result->reason);
    }

    public function test_reason_without_any_match_names_the_gap(): void
    {
        $result = (new FallbackMatcher)->score(
            $this->vacancy(['required_skills' => ['Go']]),
            $this->profile(),
        );

        $this->assertSame([], $result->matched);
        $this->assertSame([], $result->reasonParts['strong']);
        $this->assertSame('Go', $result->reasonParts['gap']);
        $this->assertStringContainsString('Go', $result->reason);
    }

    /** A vacancy that lists nothing still gets a one-sentence reason. */
    public function test_vacancy_without_requirements_still_gets_a_reason(): void
    {
        $result = (new FallbackMatcher)->score(
            $this->vacancy(['required_skills' => [], 'seniority' => null]),
            $this->profile(),
        );

        $this->assertSame([], $result->matched);
        $this->assertSame([], $result->missing);
        $this->assertNotSame('', $result->reason);
    }

    /** SC-802 */
    public function test_same_inputs_always_produce_the_same_reason(): void
    {
        $matcher = new FallbackMatcher;
        $first = $matcher->score($this->vacancy(), $this->profile());

        for ($i = 0; $i < 5; $i++) {
            $again = $matcher->score($this->vacancy(), $this->profile());
            $this->assertSame($first->reason, $again->reason);
            $this->assertSame($first->reasonParts, $again->reasonParts);
        }
    }

    /** FR-802: the explainer works from factors and lists alone, so any matcher can use it. */
    public function test_explainer_is_deterministic_for_any_matcher(): void
    {
        $explainer = new MatchExplainer;
        $factors = ['skills' => 0.66, 'stack' => 0.5, 'languages' => 0.5, 'seniority' => 1.0];

        $a = $explainer->explain($factors, ['React', 'TypeScript'], ['GraphQL']);
        $b = $explainer->explain($factors, ['React', 'TypeScript'], ['GraphQL']);

        $this->assertSame($a, $b);
        $this->assertSame(['React', 'TypeScript'], $a['strong']);
        $this->assertSame('GraphQL', $a['gap']);
        $this->assertStringContainsString('GraphQL', $a['reason']);
    }
}

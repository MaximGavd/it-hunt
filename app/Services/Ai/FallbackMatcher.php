<?php

namespace App\Services\Ai;

use App\Models\CandidateProfile;
use App\Models\Vacancy;

/**
 * Deterministic keyword/heuristic matcher used when AI is disabled or
 * unavailable (spec 001 T011, FR-046). Explainable by construction: every
 * factor is a plain overlap ratio over real vacancy/profile data.
 */
class FallbackMatcher implements AiMatchingService
{
    public function isAi(): bool
    {
        return false;
    }

    public function score(Vacancy $vacancy, CandidateProfile $profile): MatchResult
    {
        $factors = [
            'skills' => $this->overlap($vacancy->required_skills ?? [], $profile->skills ?? []),
            'stack' => $this->overlap($vacancy->technologies ?? [], $profile->technologies ?? []),
            'languages' => $this->overlap($vacancy->languages ?? [], $profile->languages ?? []),
            'seniority' => $this->seniorityFit($vacancy->seniority, $profile->seniority),
        ];

        return $this->fromFactors($factors);
    }

    public function scoreText(Vacancy $vacancy, string $text): MatchResult
    {
        $haystack = mb_strtolower($text);
        $contains = fn (array $terms): float => count($terms) === 0 ? 0.5
            : count(array_filter($terms, fn ($t) => str_contains($haystack, mb_strtolower((string) $t)))) / count($terms);

        $factors = [
            'skills' => $contains($vacancy->required_skills ?? []),
            'stack' => $contains($vacancy->technologies ?? []),
            'languages' => $contains($vacancy->languages ?? []),
            'seniority' => $vacancy->seniority && str_contains($haystack, mb_strtolower($vacancy->seniority)) ? 1.0 : 0.5,
        ];

        return $this->fromFactors($factors);
    }

    /** Weighted average of factors -> 0-100 score + band. */
    private function fromFactors(array $factors): MatchResult
    {
        $weights = ['skills' => 0.4, 'stack' => 0.3, 'languages' => 0.15, 'seniority' => 0.15];

        $score = 0.0;
        foreach ($weights as $key => $weight) {
            $score += ($factors[$key] ?? 0.0) * $weight;
        }

        $score = (int) round($score * 100);

        return new MatchResult($score, MatchResult::categoryFor($score), $factors, false);
    }

    /** Case-insensitive overlap ratio of $required covered by $offered. */
    private function overlap(array $required, array $offered): float
    {
        if ($required === []) {
            return 0.5; // nothing required -> neutral contribution
        }

        $offered = array_map(fn ($v) => mb_strtolower(trim((string) $v)), $offered);
        $hits = array_filter($required, fn ($r) => in_array(mb_strtolower(trim((string) $r)), $offered, true));

        return count($hits) / count($required);
    }

    private function seniorityFit(?string $required, ?string $actual): float
    {
        if ($required === null || $actual === null) {
            return 0.5;
        }

        $order = ['junior' => 0, 'mid' => 1, 'senior' => 2, 'lead' => 3];
        $r = $order[mb_strtolower($required)] ?? null;
        $a = $order[mb_strtolower($actual)] ?? null;

        if ($r === null || $a === null) {
            return mb_strtolower($required) === mb_strtolower($actual) ? 1.0 : 0.5;
        }

        return match (true) {
            $a === $r => 1.0,
            $a > $r => 0.8,   // overqualified: still a strong fit
            $a === $r - 1 => 0.5,
            default => 0.2,
        };
    }
}

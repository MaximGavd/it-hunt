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
    /** Vacancy requirement groups that feed the matched and missing lists, in reading order. */
    private const GROUPS = ['required_skills', 'technologies', 'languages'];

    private readonly MatchExplainer $explainer;

    public function __construct(?MatchExplainer $explainer = null)
    {
        $this->explainer = $explainer ?? new MatchExplainer;
    }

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

        $normalise = fn (array $items): array => array_map(fn ($v) => mb_strtolower(trim((string) $v)), $items);
        $offered = [
            'required_skills' => $normalise($profile->skills ?? []),
            'technologies' => $normalise($profile->technologies ?? []),
            'languages' => $normalise($profile->languages ?? []),
        ];

        [$matched, $missing] = $this->split(
            $vacancy,
            fn (string $group, string $term) => in_array(mb_strtolower($term), $offered[$group], true),
        );

        return $this->fromFactors($factors, $matched, $missing);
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

        [$matched, $missing] = $this->split(
            $vacancy,
            fn (string $group, string $term) => str_contains($haystack, mb_strtolower($term)),
        );

        return $this->fromFactors($factors, $matched, $missing);
    }

    /**
     * Split what the vacancy asks for into what the candidate has and lacks.
     * Keeps the vacancy's spelling and order; an item listed twice appears once,
     * and one found in any group counts as matched.
     *
     * @param  callable(string, string): bool  $has  (group, term) => candidate has it
     * @return array{list<string>, list<string>}
     */
    private function split(Vacancy $vacancy, callable $has): array
    {
        $matched = [];
        $missing = [];

        foreach (self::GROUPS as $group) {
            foreach ($vacancy->{$group} ?? [] as $term) {
                $term = trim((string) $term);
                if ($term === '') {
                    continue;
                }

                $key = mb_strtolower($term);
                if ($has($group, $term)) {
                    $matched[$key] ??= $term;
                } else {
                    $missing[$key] ??= $term;
                }
            }
        }

        return [array_values($matched), array_values(array_diff_key($missing, $matched))];
    }

    /** Weighted average of factors -> 0-100 score + band + reason. */
    private function fromFactors(array $factors, array $matched, array $missing): MatchResult
    {
        $weights = ['skills' => 0.4, 'stack' => 0.3, 'languages' => 0.15, 'seniority' => 0.15];

        $score = 0.0;
        foreach ($weights as $key => $weight) {
            $score += ($factors[$key] ?? 0.0) * $weight;
        }

        $score = (int) round($score * 100);

        $explained = $this->explainer->explain($factors, $matched, $missing);

        return new MatchResult(
            $score,
            MatchResult::categoryFor($score),
            $factors,
            false,
            $explained['reason'],
            $matched,
            $missing,
            ['strong' => $explained['strong'], 'gap' => $explained['gap']],
        );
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

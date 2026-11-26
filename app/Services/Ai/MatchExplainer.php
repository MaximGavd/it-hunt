<?php

namespace App\Services\Ai;

/**
 * Builds the one-sentence reason shown next to a match score (spec 009 FR-802).
 *
 * Pure and deterministic: it reads only the four factors and the matched and
 * missing lists, so it gives the same answer for any matcher that fills them.
 * No model is called. The sentence is English source text; the structured
 * `strong` and `gap` parts let the page translate it.
 */
class MatchExplainer
{
    /** How many strongest matches the reason names. */
    private const MAX_STRONG = 2;

    /**
     * @param  array<string, float|int>  $factors  skills|stack|languages|seniority, each 0-1
     * @param  list<string>  $matched  vacancy requirements the profile has, strongest first
     * @param  list<string>  $missing  vacancy requirements the profile lacks, weakest gap first
     * @return array{reason: string, strong: list<string>, gap: ?string}
     */
    public function explain(array $factors, array $matched, array $missing): array
    {
        $strong = array_slice(array_values($matched), 0, self::MAX_STRONG);
        $gap = $missing === [] ? null : array_values($missing)[0];

        return [
            'reason' => $this->sentence($factors, $strong, $gap),
            'strong' => $strong,
            'gap' => $gap,
        ];
    }

    /** @param  list<string>  $strong */
    private function sentence(array $factors, array $strong, ?string $gap): string
    {
        $names = implode(' and ', $strong);

        return match (true) {
            $strong !== [] && $gap !== null => "Matches {$names}, but {$gap} is missing.",
            $strong !== [] => "Matches {$names}.",
            $gap !== null => "{$gap} is missing from the profile.",
            default => $this->withoutLists($factors),
        };
    }

    /** Nothing to name: fall back to the seniority factor, the only one left to speak about. */
    private function withoutLists(array $factors): string
    {
        $seniority = (float) ($factors['seniority'] ?? 0.5);

        return match (true) {
            $seniority >= 0.8 => 'Seniority fits the role.',
            $seniority < 0.5 => 'Seniority is below the level asked for.',
            default => 'Not enough detail to compare this profile with the role.',
        };
    }
}

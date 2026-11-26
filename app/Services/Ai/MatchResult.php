<?php

namespace App\Services\Ai;

/**
 * Result of scoring an application/candidate against a vacancy (FR-023/FR-140).
 */
class MatchResult
{
    public function __construct(
        public readonly int $score,          // 0-100
        public readonly string $category,    // excellent|strong|good|potential|weak|not_suitable
        public readonly array $factors,      // explainable contributions (FR-023, NFR-007)
        public readonly bool $isAiScored,    // false => deterministic fallback (FR-046)
        public readonly string $reason = '', // one sentence, English source text (spec 009 FR-801)
        public readonly array $matched = [], // vacancy skills/stack/languages the profile has
        public readonly array $missing = [], // vacancy skills/stack/languages the profile lacks
        /** @var array{strong: list<string>, gap: ?string} structured parts of $reason, for translation */
        public readonly array $reasonParts = ['strong' => [], 'gap' => null],
    ) {
    }

    /** Map a 0-100 score to its category band (spec 002 FR-140 bands). */
    public static function categoryFor(int $score): string
    {
        return match (true) {
            $score >= 90 => 'excellent',
            $score >= 80 => 'strong',
            $score >= 70 => 'good',
            $score >= 55 => 'potential',
            $score >= 40 => 'weak',
            default => 'not_suitable',
        };
    }
}

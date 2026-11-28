<?php

namespace App\Services\Ai;

use App\Models\CandidateProfile;
use App\Models\Vacancy;

/**
 * Provider-agnostic matching layer (spec 001 T011, constitution Principle I).
 *
 * Implementations MUST degrade gracefully: when a provider is unavailable the
 * binding falls back to {@see FallbackMatcher} and results are labeled non-AI
 * (FR-046). AI must never block core browse/apply/post flows.
 */
interface AiMatchingService
{
    /** Whether this implementation performs real AI (semantic) matching. */
    public function isAi(): bool;

    /**
     * Score a candidate profile against a vacancy.
     */
    public function score(Vacancy $vacancy, CandidateProfile $profile): MatchResult;

    /**
     * Score raw resume/profile text (guest applications, FR-007a) against a vacancy.
     */
    public function scoreText(Vacancy $vacancy, string $text): MatchResult;
}

<?php

namespace App\Services\Ai;

use App\Models\CandidateProfile;
use App\Models\Vacancy;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * The best published vacancies for a candidate profile (spec 009 FR-805).
 *
 * Scores the newest published vacancies with the bound matcher, in-process:
 * at most {@see self::MAX_CANDIDATES} are scored, ranked by score and then by
 * how recently they were published, and the top {@see self::LIMIT} are kept.
 * A vacancy the matcher cannot score is logged and skipped (FR-807).
 */
class TopMatches
{
    public const LIMIT = 3;

    public const MAX_CANDIDATES = 500;

    public function __construct(private readonly AiMatchingService $matcher)
    {
    }

    /**
     * @return Collection<int, array{vacancy: Vacancy, match: MatchResult}>
     */
    public function for(CandidateProfile $profile): Collection
    {
        return Vacancy::query()
            ->with('company:id,name,slug,verification_status')
            ->where('status', 'published')
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->limit(self::MAX_CANDIDATES)
            ->get()
            ->map(function (Vacancy $vacancy) use ($profile) {
                try {
                    return ['vacancy' => $vacancy, 'match' => $this->matcher->score($vacancy, $profile)];
                } catch (Throwable $e) {
                    Log::error('Top match scoring failed', ['vacancy_id' => $vacancy->id, 'exception' => $e]);

                    return null;
                }
            })
            ->filter()
            // The query already put the newest first and sortByDesc is stable, so ties stay newest first.
            ->sortByDesc(fn (array $row) => $row['match']->score)
            ->take(self::LIMIT)
            ->values();
    }
}

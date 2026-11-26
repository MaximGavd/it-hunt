<?php

namespace App\Http\Controllers;

use App\Models\CandidateProfile;
use App\Services\Ai\TopMatches;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Dashboard (spec 015). A candidate gets `topMatches`, `applicationCounts` (one count per
 * stage, zero when empty) and `updates` (the latest two notifications, the rows the
 * applications page reads). Employers, HR and admins keep the link hub: no extra props.
 */
class DashboardController extends Controller
{
    public const STAGES = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected'];

    public const UPDATES_LIMIT = 2;

    public function __invoke(Request $request, TopMatches $topMatches): Response
    {
        $user = $request->user();

        if (! $user->isCandidate()) {
            return Inertia::render('dashboard');
        }

        /** @var CandidateProfile|null $profile */
        $profile = $user->candidateProfile;

        return Inertia::render('dashboard', [
            'hasProfile' => $profile !== null,
            'topMatches' => $profile === null
                ? []
                : $topMatches->for($profile)->map(fn (array $row) => $this->presentMatch($row))->values()->all(),
            'applicationCounts' => $this->applicationCounts($profile),
            'updates' => $user->appNotifications()
                ->latest()
                ->latest('id')
                ->limit(self::UPDATES_LIMIT)
                ->get(['id', 'type', 'data', 'read_at', 'created_at']),
        ]);
    }

    /** @return array<string, int> */
    private function applicationCounts(?CandidateProfile $profile): array
    {
        $counts = array_fill_keys(self::STAGES, 0);

        if ($profile === null) {
            return $counts;
        }

        $profile->applications()
            ->selectRaw('stage, count(*) as total')
            ->groupBy('stage')
            ->pluck('total', 'stage')
            ->each(function ($total, $stage) use (&$counts) {
                if (array_key_exists($stage, $counts)) {
                    $counts[$stage] = (int) $total;
                }
            });

        return $counts;
    }

    /**
     * @param  array{vacancy: \App\Models\Vacancy, match: \App\Services\Ai\MatchResult}  $row
     * @return array<string, mixed>
     */
    private function presentMatch(array $row): array
    {
        $vacancy = $row['vacancy'];

        return [
            'id' => $vacancy->id,
            'slug' => $vacancy->slug,
            'title' => $vacancy->title,
            'company' => [
                'name' => $vacancy->company?->name,
                'slug' => $vacancy->company?->slug,
            ],
            'seniority' => $vacancy->seniority,
            'work_type' => $vacancy->work_type,
            'location' => $vacancy->location,
            'salary' => $vacancy->salaryOriginalBlock(),
            'match' => $row['match']->toProps(),
        ];
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Vacancy;
use App\Services\Ai\TopMatches;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Home page (spec 010). `featured` is the "ranked for you" row: the best three published
 * vacancies with their `match` for a candidate with a profile, otherwise the three newest
 * published vacancies with `match: null` (a guest has no profile to score).
 */
class HomePageController extends Controller
{
    public function index(Request $request, TopMatches $topMatches): Response
    {
        $user = $request->user();
        $profile = $user?->isCandidate() ? $user->candidateProfile : null;

        $featured = $profile !== null
            ? $topMatches->for($profile)->map(fn (array $row) => $this->present($row['vacancy'], $row['match']->toProps()))
            : collect();

        // No profile, or nothing could be scored: show the newest instead of an empty row.
        if ($featured->isEmpty()) {
            $featured = $this->newest();
        }

        return Inertia::render('home', ['featured' => $featured->values()->all()]);
    }

    /** @return Collection<int, array<string, mixed>> */
    private function newest(): Collection
    {
        return Vacancy::query()
            ->with('company:id,name,slug,verification_status')
            ->where('status', 'published')
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->limit(TopMatches::LIMIT)
            ->get()
            ->map(fn (Vacancy $vacancy) => $this->present($vacancy, null));
    }

    /**
     * @param  array<string, mixed>|null  $match
     * @return array<string, mixed>
     */
    private function present(Vacancy $vacancy, ?array $match): array
    {
        return [
            'id' => $vacancy->id,
            'slug' => $vacancy->slug,
            'title' => $vacancy->title,
            'company' => [
                'name' => $vacancy->company?->name,
                'slug' => $vacancy->company?->slug,
                'verified' => $vacancy->company?->isVerified() ?? false,
            ],
            'seniority' => $vacancy->seniority,
            'work_type' => $vacancy->work_type,
            'employment_type' => $vacancy->employment_type,
            'location' => $vacancy->location,
            'salary' => $vacancy->salaryOriginalBlock(),
            'match' => $match,
        ];
    }
}

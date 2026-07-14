<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use App\Models\Vacancy;
use App\Models\VacancyView;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Public vacancy page: GET /jobs/{vacancy:slug} (spec 001 T023).
 * Closed vacancies keep their canonical page but stop accepting applications.
 */
class VacancyController extends Controller
{
    public function show(Request $request, Vacancy $vacancy): Response
    {
        abort_unless(in_array($vacancy->status, ['published', 'closed'], true), 404);

        $this->recordView($request, $vacancy);

        $profile = $request->user()?->candidateProfile;
        $alreadyApplied = $profile !== null
            && $vacancy->applications()->where('candidate_profile_id', $profile->id)->exists();

        return Inertia::render('vacancy', [
            'vacancy' => [
                'id' => $vacancy->id,
                'slug' => $vacancy->slug,
                'title' => $vacancy->title,
                'description' => $vacancy->description,
                'required_skills' => $vacancy->required_skills ?? [],
                'technologies' => $vacancy->technologies ?? [],
                'seniority' => $vacancy->seniority,
                'languages' => $vacancy->languages ?? [],
                'salary_min' => $vacancy->salary_min,
                'salary_max' => $vacancy->salary_max,
                'currency' => $vacancy->currency,
                'work_type' => $vacancy->work_type,
                'employment_type' => $vacancy->employment_type,
                'location' => $vacancy->location,
                'status' => $vacancy->status,
                'published_at' => $vacancy->published_at?->toIso8601String(),
            ],
            'company' => [
                'name' => $vacancy->company?->name,
                'slug' => $vacancy->company?->slug,
                'size' => $vacancy->company?->size,
                'verified' => $vacancy->company?->isVerified() ?? false,
            ],
            'alreadyApplied' => $alreadyApplied,
            'canApply' => $vacancy->status === 'published' && ! $alreadyApplied,
            'isCandidate' => $request->user() === null || $request->user()->isCandidate(),
        ]);
    }

    /** Session-deduplicated view recording for analytics (FR-029, spec 002 T037b groundwork). */
    private function recordView(Request $request, Vacancy $vacancy): void
    {
        $hash = sha1($request->session()->getId() ?: $request->ip());

        $recentlyCounted = VacancyView::query()
            ->where('vacancy_id', $vacancy->id)
            ->where('session_hash', $hash)
            ->where('created_at', '>=', now()->subHours(6))
            ->exists();

        if (! $recentlyCounted) {
            VacancyView::create([
                'vacancy_id' => $vacancy->id,
                'viewer_user_id' => $request->user()?->id,
                'session_hash' => $hash,
                'created_at' => now(),
            ]);
        }
    }
}

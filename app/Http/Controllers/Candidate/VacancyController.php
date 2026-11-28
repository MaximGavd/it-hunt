<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use App\Models\Vacancy;
use App\Models\VacancyView;
use App\Services\Ai\AiMatchingService;
use App\Services\Matching\VacancyConditions;
use App\Services\Translation\ContentTranslator;
use App\Services\Translation\TranslatableField;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * Public vacancy page: GET /jobs/{vacancy:slug} (spec 001 T023).
 * Closed vacancies keep their canonical page but stop accepting applications.
 *
 * Spec 005: `vacancy.*` always carries the stored original (FR-427). Cached
 * translations of title and description ride along in `translated`; fields
 * with no valid cache entry are resolved after first paint by the deferred
 * `contentTranslations` prop, never in this request (FR-422,
 * contracts/content-translation.md). With no provider configured the prop is
 * left out altogether and the originals show quietly. The follow-up re-runs
 * this action, so ContentTranslator::deferredProp() keeps the prop in the
 * partial response even when another request cached everything meanwhile.
 */
class VacancyController extends Controller
{
    public function show(
        Request $request,
        Vacancy $vacancy,
        ContentTranslator $translator,
        AiMatchingService $matcher,
        VacancyConditions $conditions,
    ): Response {
        abort_unless(in_array($vacancy->status, ['published', 'closed'], true), 404);

        $this->recordView($request, $vacancy);

        $profile = $request->user()?->candidateProfile;
        $match = $this->matchFor($request, $matcher, $vacancy);
        $alreadyApplied = $profile !== null
            && $vacancy->applications()->where('candidate_profile_id', $profile->id)->exists();

        $locale = app()->getLocale();
        $fields = [TranslatableField::for($vacancy, 'title'), TranslatableField::for($vacancy, 'description')];
        $hits = $translator->lookup($fields, $locale);
        $client = $request->session()->getId() ?: (string) $request->ip();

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
                'salary' => $vacancy->salaryOriginalBlock(),
                'terms' => $vacancy->termsBlock(),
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
            'translated' => [
                'title' => $hits[$fields[0]->key()] ?? null,
                'description' => $hits[$fields[1]->key()] ?? null,
            ],
            ...$translator->deferredProp($request, $fields, $hits, $locale, $client),
            'match' => $match,
            'conditions' => $this->conditionsFor($request, $conditions, $vacancy),
            'similar' => $this->similarTo($vacancy),
            'alreadyApplied' => $alreadyApplied,
            'canApply' => $vacancy->status === 'published' && ! $alreadyApplied,
            'isCandidate' => $request->user() === null || $request->user()->isCandidate(),
        ]);
    }

    /**
     * Up to three other published vacancies for the "Similar jobs" row (spec 012 T006):
     * the most required skills in common (case-insensitive, at least one), the same
     * seniority first, newest as the tie-break. Deterministic, no model.
     *
     * @return list<array<string, mixed>>
     */
    private function similarTo(Vacancy $vacancy): array
    {
        $key = fn (mixed $skill): string => mb_strtolower(trim((string) $skill));
        $wanted = collect($vacancy->required_skills ?? [])->map($key)->filter()->unique()->values();

        if ($wanted->isEmpty()) {
            return [];
        }

        return Vacancy::query()
            ->with('company')
            ->where('status', 'published')
            ->whereKeyNot($vacancy->getKey())
            ->latest('published_at')
            ->limit(500)
            ->get()
            ->map(fn (Vacancy $other) => [
                'vacancy' => $other,
                'shared' => collect($other->required_skills ?? [])->map($key)->filter()->unique()->intersect($wanted)->count(),
                'sameSeniority' => $vacancy->seniority !== null && $other->seniority === $vacancy->seniority ? 1 : 0,
            ])
            ->filter(fn (array $row) => $row['shared'] > 0)
            ->sort(fn (array $a, array $b) => [$b['shared'], $b['sameSeniority'], $b['vacancy']->published_at, $b['vacancy']->id]
                <=> [$a['shared'], $a['sameSeniority'], $a['vacancy']->published_at, $a['vacancy']->id])
            ->take(3)
            ->map(fn (array $row) => [
                'id' => $row['vacancy']->id,
                'slug' => $row['vacancy']->slug,
                'title' => $row['vacancy']->title,
                'company' => [
                    'name' => $row['vacancy']->company?->name,
                    'verified' => $row['vacancy']->company?->isVerified() ?? false,
                ],
                'location' => $row['vacancy']->location,
                'seniority' => $row['vacancy']->seniority,
                'work_type' => $row['vacancy']->work_type,
                'required_skills' => $row['vacancy']->required_skills ?? [],
                'technologies' => $row['vacancy']->technologies ?? [],
                'salary' => $row['vacancy']->salaryOriginalBlock(),
                'published_at' => $row['vacancy']->published_at?->toIso8601String(),
            ])
            ->values()
            ->all();
    }

    /**
     * The signed-in candidate's match for this vacancy (spec 009 FR-804), or
     * `null` for guests, employers and candidates without a profile. A scoring
     * error is logged and never breaks the page (FR-807).
     *
     * @return array<string, mixed>|null
     */
    private function matchFor(Request $request, AiMatchingService $matcher, Vacancy $vacancy): ?array
    {
        $user = $request->user();
        $profile = $user?->isCandidate() ? $user->candidateProfile : null;

        if ($profile === null) {
            return null;
        }

        try {
            return $matcher->score($vacancy, $profile)->toProps();
        } catch (Throwable $e) {
            Log::error('Match scoring failed on vacancy page', ['vacancy_id' => $vacancy->id, 'exception' => $e]);

            return null;
        }
    }

    /**
     * Matched, mismatched and clarification-needed terms against the signed-in candidate's saved
     * profile (spec 028 AC-4), or `null` for guests, employers and candidates without a profile, so
     * no candidate-derived value is ever sent to anyone else. A failure is logged and never breaks
     * the page.
     *
     * @return array<string, list<array<string, mixed>>>|null
     */
    private function conditionsFor(Request $request, VacancyConditions $conditions, Vacancy $vacancy): ?array
    {
        $user = $request->user();
        $profile = $user?->isCandidate() ? $user->candidateProfile : null;

        if ($profile === null) {
            return null;
        }

        try {
            return $conditions->evaluate($vacancy, $profile);
        } catch (Throwable $e) {
            Log::error('Condition matching failed on vacancy page', ['vacancy_id' => $vacancy->id, 'exception' => $e]);

            return null;
        }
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

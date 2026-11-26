<?php

namespace App\Http\Controllers\Hr;

use App\Http\Controllers\Controller;
use App\Models\Application;
use App\Models\Vacancy;
use App\Services\Ai\MatchExplainer;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * HR applicant pipeline: GET /employer/vacancies/{vacancy}/pipeline
 * (spec 001 T033, contracts/applications.md; analytics per FR-029/T037b).
 */
class PipelineController extends Controller
{
    private const STAGES = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected'];

    public function show(Request $request, Vacancy $vacancy): Response
    {
        $this->authorize('manage', $vacancy);

        $query = $vacancy->applications()
            ->with(['candidateProfile.user:id,name,email', 'notes.author:id,name']);

        if ($categories = (array) $request->input('category', [])) {
            $query->whereIn('ai_category', $categories);
        }
        if ($stages = (array) $request->input('stage', [])) {
            $query->whereIn('stage', $stages);
        }

        $sort = $request->input('sort', 'score_desc');
        match ($sort) {
            'date' => $query->latest(),
            'stage' => $query->orderBy('stage'),
            default => $query->orderByDesc('ai_match_score'),
        };

        $applications = $query->paginate(50)->withQueryString();

        // Reasons come from the stored factors: nothing is rescored here (spec 009 FR-806).
        $explainer = new MatchExplainer;

        $applicants = collect($applications->items())->map(fn (Application $a) => [
            'application_id' => $a->id,
            'name' => $a->isGuest() ? __(':name (guest)', ['name' => $a->guest_name]) : $a->candidateProfile?->user?->name,
            'email' => $a->isGuest() ? $a->guest_email : $a->candidateProfile?->user?->email,
            'headline' => $a->candidateProfile?->headline,
            'seniority' => $a->candidateProfile?->seniority,
            'years_experience' => $a->candidateProfile?->years_experience,
            'technologies' => $a->candidateProfile?->technologies ?? [],
            'ai_match_score' => $a->ai_match_score,
            'ai_category' => $a->ai_category,
            'ai_factors' => $a->ai_factors,
            'is_ai_scored' => $a->is_ai_scored,
            ...$this->reason($explainer, $a),
            'stage' => $a->stage,
            'cover_note' => $a->cover_note,
            'applied_at' => $a->created_at?->toDateString(),
            'is_guest' => $a->isGuest(),
            'notes' => $a->notes->map(fn ($n) => [
                'id' => $n->id,
                'body' => $n->body,
                'author' => $n->author?->name,
                'at' => $n->created_at?->toDateTimeString(),
            ]),
        ]);

        return Inertia::render('hr/pipeline', [
            'vacancy' => [
                'id' => $vacancy->id,
                'slug' => $vacancy->slug,
                'title' => $vacancy->title,
                'status' => $vacancy->status,
            ],
            'applicants' => $applicants,
            'meta' => [
                'total' => $applications->total(),
                'page' => $applications->currentPage(),
                'grouped' => $vacancy->applications()
                    ->selectRaw('ai_category, count(*) as n')
                    ->groupBy('ai_category')
                    ->pluck('n', 'ai_category'),
            ],
            'analytics' => $this->analytics($vacancy),
            'filters' => [
                'category' => $categories,
                'stage' => $stages,
                'sort' => $sort,
            ],
        ]);
    }

    /**
     * `reason` plus its structured parts for translation. A failure here never
     * breaks the pipeline (constitution I): the applicant just has no reason text.
     *
     * @return array{reason: string, reason_parts: array{strong: list<string>, gap: ?string}}
     */
    private function reason(MatchExplainer $explainer, Application $a): array
    {
        try {
            $explained = $explainer->explainStored($a->ai_factors, (bool) $a->is_ai_scored);
        } catch (Throwable $e) {
            report($e);
            $explained = ['reason' => 'Not scored yet.', 'strong' => [], 'gap' => null];
        }

        return [
            'reason' => $explained['reason'],
            'reason_parts' => ['strong' => $explained['strong'], 'gap' => $explained['gap']],
        ];
    }

    /** Basic per-vacancy analytics: views, applications, pipeline funnel (FR-029). */
    private function analytics(Vacancy $vacancy): array
    {
        $funnel = $vacancy->applications()
            ->selectRaw('stage, count(*) as n')
            ->groupBy('stage')
            ->pluck('n', 'stage');

        return [
            'views' => $vacancy->views()->count(),
            'applications' => $vacancy->applications()->count(),
            'funnel' => collect(self::STAGES)->mapWithKeys(fn ($s) => [$s => (int) ($funnel[$s] ?? 0)]),
        ];
    }
}

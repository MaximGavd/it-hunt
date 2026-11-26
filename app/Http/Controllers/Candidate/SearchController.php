<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use App\Models\Vacancy;
use App\Services\Ai\AiMatchingService;
use App\Services\Search\SemanticSearch;
use App\Services\Translation\ContentTranslator;
use App\Services\Translation\TranslatableField;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * Canonical public job search: GET /jobs (spec 001 T021, contracts/search.md).
 *
 * Spec 005: search and ranking run on the stored originals only (FR-427). Each
 * card gets `translated.title` when a valid cached translation exists; every
 * uncached title is resolved by one batched deferred `contentTranslations`
 * prop after first paint (FR-420, FR-422, FR-432); with no provider
 * configured the prop is left out altogether.
 *
 * Spec 009: a signed-in candidate with a profile gets `match` on each of the
 * page's results; everyone else gets `null`.
 */
class SearchController extends Controller
{
    /** A search page scores at most this many vacancies (spec 009 NFR-801). */
    private const MAX_SCORED = 20;

    public function __invoke(
        Request $request,
        SemanticSearch $search,
        ContentTranslator $translator,
        AiMatchingService $matcher,
    ): Response
    {
        // `q` is canonical; `search` kept for legacy links (/services?search=...).
        $query = $request->input('q', $request->input('search'));

        $filters = [
            'seniority' => $request->input('seniority'),
            'work_type' => $request->input('work_type'),
            'employment_type' => $request->input('employment_type'),
            'technologies' => $request->input('technologies', []),
            'languages' => $request->input('languages', []),
            'salary_min' => $request->input('salary_min'),
            'salary_max' => $request->input('salary_max'),
            'location' => $request->input('location'),
        ];

        $page = max(1, (int) $request->input('page', 1));
        $perPage = min(50, max(5, (int) $request->input('per_page', 20)));

        $sort = SemanticSearch::normalizeSort($request->input('sort'));

        $result = $search->search($query, array_filter($filters, fn ($v) => $v !== null && $v !== '' && $v !== []), $page, $perPage, $sort);

        $locale = app()->getLocale();
        $fields = $result['results']
            ->map(fn (array $card) => new TranslatableField('vacancy', $card['id'], 'title', (string) $card['title']))
            ->all();
        $hits = $translator->lookup($fields, $locale);
        $client = $request->session()->getId() ?: (string) $request->ip();

        $matches = $this->matchesFor($request, $matcher, $result['results']->pluck('id')->all());

        return Inertia::render('search', [
            'results' => $result['results']->map(fn (array $card) => $card + [
                'translated' => ['title' => $hits["vacancy:{$card['id']}:title"] ?? null],
                'match' => $matches[$card['id']] ?? null,
            ]),
            ...$translator->deferredProp($request, $fields, $hits, $locale, $client),
            'meta' => [
                'page' => $result['page'],
                'per_page' => $result['per_page'],
                'total' => $result['total'],
                'ai' => $result['ai'],
            ],
            'suggestions' => $result['suggestions'],
            'matching_on' => $this->matchingOn($request),
            'applied_filters' => array_merge(['q' => $query], $filters, ['sort' => $sort]),
        ]);
    }

    /**
     * What the matcher goes on, for the "Matching on" aside (spec 011 FR-5): the
     * candidate's own profile signals plus the empty ones as `gaps`. `null` for
     * everyone except a candidate with a profile.
     *
     * @return array{seniority: ?string, skills: list<string>, languages: list<string>, work_types: list<string>, gaps: list<string>}|null
     */
    private function matchingOn(Request $request): ?array
    {
        $user = $request->user();
        $profile = $user?->isCandidate() ? $user->candidateProfile : null;

        if ($profile === null) {
            return null;
        }

        $skills = collect([...($profile->skills ?? []), ...($profile->technologies ?? [])])
            ->filter(fn ($skill) => is_string($skill) && trim($skill) !== '')
            ->unique(fn (string $skill) => mb_strtolower($skill))
            ->values()
            ->all();
        $languages = array_values(array_filter($profile->languages ?? [], fn ($language) => is_string($language) && trim($language) !== ''));
        $seniority = $profile->seniority ?: null;

        return [
            'seniority' => $seniority,
            'skills' => $skills,
            'languages' => $languages,
            'work_types' => array_values($profile->work_types ?? []),
            'gaps' => array_values(array_filter([
                $skills === [] ? 'skills' : null,
                $seniority === null ? 'seniority' : null,
                $languages === [] ? 'languages' : null,
            ])),
        ];
    }

    /**
     * `match` per vacancy id for the page's results (spec 009 FR-803), scored
     * in-process with the bound matcher. Empty unless the user is a candidate
     * with a profile, so everyone else gets `null`. One query loads the page's
     * vacancies (NFR-801); a vacancy that fails to score is logged and left
     * out, so that card shows `null` and the page still renders (FR-807).
     *
     * @param  list<int>  $ids  the page's results; only the first MAX_SCORED are scored
     * @return array<int, array<string, mixed>>
     */
    private function matchesFor(Request $request, AiMatchingService $matcher, array $ids): array
    {
        $user = $request->user();
        $profile = $user?->isCandidate() ? $user->candidateProfile : null;

        if ($profile === null || $ids === []) {
            return [];
        }

        $matches = [];
        foreach (Vacancy::query()->whereIn('id', array_slice($ids, 0, self::MAX_SCORED))->get() as $vacancy) {
            try {
                $matches[$vacancy->id] = $matcher->score($vacancy, $profile)->toProps();
            } catch (Throwable $e) {
                Log::error('Match scoring failed on search', ['vacancy_id' => $vacancy->id, 'exception' => $e]);
            }
        }

        return $matches;
    }
}

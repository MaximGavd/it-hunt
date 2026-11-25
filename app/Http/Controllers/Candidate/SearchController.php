<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use App\Services\Search\SemanticSearch;
use App\Services\Translation\ContentTranslator;
use App\Services\Translation\TranslatableField;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Canonical public job search: GET /jobs (spec 001 T021, contracts/search.md).
 *
 * Spec 005: search and ranking run on the stored originals only (FR-427). Each
 * card gets `translated.title` when a valid cached translation exists; every
 * uncached title is resolved by one batched deferred `contentTranslations`
 * prop after first paint (FR-420, FR-422, FR-432); with no provider
 * configured the prop is left out altogether.
 */
class SearchController extends Controller
{
    public function __invoke(Request $request, SemanticSearch $search, ContentTranslator $translator): Response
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

        $result = $search->search($query, array_filter($filters, fn ($v) => $v !== null && $v !== '' && $v !== []), $page, $perPage);

        $locale = app()->getLocale();
        $fields = $result['results']
            ->map(fn (array $card) => new TranslatableField('vacancy', $card['id'], 'title', (string) $card['title']))
            ->all();
        $hits = $translator->lookup($fields, $locale);
        $client = $request->session()->getId() ?: (string) $request->ip();

        return Inertia::render('search', [
            'results' => $result['results']->map(fn (array $card) => $card + [
                'translated' => ['title' => $hits["vacancy:{$card['id']}:title"] ?? null],
            ]),
            ...$translator->deferredProp($request, $fields, $hits, $locale, $client),
            'meta' => [
                'page' => $result['page'],
                'per_page' => $result['per_page'],
                'total' => $result['total'],
                'ai' => $result['ai'],
            ],
            'suggestions' => $result['suggestions'],
            'applied_filters' => array_merge(['q' => $query], $filters),
        ]);
    }
}

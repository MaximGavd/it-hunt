<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use App\Services\Search\SemanticSearch;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Canonical public job search: GET /jobs (spec 001 T021, contracts/search.md).
 */
class SearchController extends Controller
{
    public function __invoke(Request $request, SemanticSearch $search): Response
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

        return Inertia::render('search', [
            'results' => $result['results'],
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

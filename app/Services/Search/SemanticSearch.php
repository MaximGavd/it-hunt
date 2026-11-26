<?php

namespace App\Services\Search;

use App\Models\Vacancy;
use Illuminate\Support\Collection;

/**
 * Job search service (spec 001 T020, FR-002/FR-003).
 *
 * Semantic (vector) search runs when an AI provider + pgvector are available;
 * until then this uses the deterministic keyword path over structured fields
 * (title/skills/technologies/description), which already satisfies the
 * "React → Frontend Engineer" requirement because related roles list the
 * technology in their stack. Results are labeled ai=false in fallback (FR-046).
 */
class SemanticSearch
{
    private const MAX_CANDIDATES = 500; // bound in-PHP relevance scoring

    public const SORT_RELEVANCE = 'relevance';

    public const SORT_NEWEST = 'newest';

    public const SORT_SALARY = 'salary';

    /** Spec 011: accepted `sort` values; anything else means relevance. */
    public const SORTS = [self::SORT_RELEVANCE, self::SORT_NEWEST, self::SORT_SALARY];

    public static function normalizeSort(mixed $sort): string
    {
        return is_string($sort) && in_array($sort, self::SORTS, true) ? $sort : self::SORT_RELEVANCE;
    }

    /**
     * @param  string  $sort  relevance (default), newest or salary; unknown values mean relevance
     * @return array{results: Collection<int, array<string, mixed>>, total: int, page: int, per_page: int, ai: bool, suggestions: list<string>}
     */
    public function search(?string $query, array $filters = [], int $page = 1, int $perPage = 20, string $sort = self::SORT_RELEVANCE): array
    {
        $sort = self::normalizeSort($sort);

        // TODO(001-US1/AI): when config('ai.enabled') and pgvector are available,
        // embed the query and rank by cosine similarity instead.
        $builder = Vacancy::query()
            ->with('company:id,name,slug,verification_status')
            ->where('status', 'published');

        $this->applyFilters($builder, $filters);

        $terms = $this->terms($query);

        if ($terms !== []) {
            $builder->where(function ($outer) use ($terms) {
                foreach ($terms as $term) {
                    $like = '%'.mb_strtolower($term).'%';
                    $outer->orWhere(function ($q) use ($like) {
                        $q->whereRaw('lower(title) like ?', [$like])
                            ->orWhereRaw('lower(description) like ?', [$like])
                            ->orWhereRaw('lower(required_skills) like ?', [$like])
                            ->orWhereRaw('lower(technologies) like ?', [$like]);
                    });
                }
            });
        }

        $matches = $builder->latest('published_at')->limit(self::MAX_CANDIDATES)->get();

        // `$matches` arrives newest first, and the sorts below are stable, so that order is the tie-break.
        $matches = $matches
            ->map(fn (Vacancy $v) => ['vacancy' => $v, 'relevance' => $terms !== [] ? $this->relevance($v, $terms) : null])
            ->values();

        $matches = match ($sort) {
            self::SORT_NEWEST => $matches,
            // Highest listed pay first (top of the range, else its bottom); unlisted pay last.
            // Ranges are compared as stored, without converting currencies.
            self::SORT_SALARY => $matches
                ->sortByDesc(fn (array $row) => (float) ($row['vacancy']->salary_max ?? $row['vacancy']->salary_min ?? -1))
                ->values(),
            default => $terms !== [] ? $matches->sortByDesc('relevance')->values() : $matches,
        };

        $total = $matches->count();
        $pageItems = $matches->forPage($page, $perPage)->values()
            ->map(fn (array $row) => $this->present($row['vacancy'], $row['relevance']));

        return [
            'results' => $pageItems,
            'total' => $total,
            'page' => $page,
            'per_page' => $perPage,
            'ai' => false, // fallback path (FR-046); flips when the vector path lands
            'suggestions' => $total === 0 ? $this->suggestions() : [],
        ];
    }

    private function applyFilters($builder, array $filters): void
    {
        if (! empty($filters['seniority'])) {
            $builder->whereIn('seniority', (array) $filters['seniority']);
        }
        if (! empty($filters['work_type'])) {
            $builder->whereIn('work_type', (array) $filters['work_type']);
        }
        if (! empty($filters['employment_type'])) {
            $builder->whereIn('employment_type', (array) $filters['employment_type']);
        }
        if (! empty($filters['location'])) {
            $builder->whereRaw('lower(location) like ?', ['%'.mb_strtolower($filters['location']).'%']);
        }
        if (! empty($filters['salary_min'])) {
            $builder->where('salary_max', '>=', (int) $filters['salary_min']);
        }
        if (! empty($filters['salary_max'])) {
            $builder->where('salary_min', '<=', (int) $filters['salary_max']);
        }
        foreach ((array) ($filters['technologies'] ?? []) as $tech) {
            $builder->where(function ($q) use ($tech) {
                $like = '%'.mb_strtolower($tech).'%';
                $q->whereRaw('lower(technologies) like ?', [$like])
                    ->orWhereRaw('lower(required_skills) like ?', [$like]);
            });
        }
        foreach ((array) ($filters['languages'] ?? []) as $language) {
            $builder->whereRaw('lower(languages) like ?', ['%'.mb_strtolower($language).'%']);
        }
    }

    /** Weighted term-hit relevance over structured fields (title > skills/stack > description). */
    private function relevance(Vacancy $vacancy, array $terms): float
    {
        $title = mb_strtolower($vacancy->title);
        $description = mb_strtolower($vacancy->description ?? '');
        $skills = array_map('mb_strtolower', array_map('strval', $vacancy->required_skills ?? []));
        $stack = array_map('mb_strtolower', array_map('strval', $vacancy->technologies ?? []));

        $score = 0.0;
        foreach ($terms as $term) {
            $t = mb_strtolower($term);
            if (str_contains($title, $t)) {
                $score += 3.0;
            }
            foreach ($skills as $skill) {
                if (str_contains($skill, $t)) {
                    $score += 2.0;
                    break;
                }
            }
            foreach ($stack as $tech) {
                if (str_contains($tech, $t)) {
                    $score += 2.0;
                    break;
                }
            }
            if (str_contains($description, $t)) {
                $score += 1.0;
            }
        }

        // Normalize to 0..1 (max possible = 8 per term).
        return round($score / (count($terms) * 8.0), 4);
    }

    private function present(Vacancy $vacancy, ?float $relevance): array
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
            'technologies' => $vacancy->technologies ?? [],
            'required_skills' => $vacancy->required_skills ?? [],
            'seniority' => $vacancy->seniority,
            'work_type' => $vacancy->work_type,
            'employment_type' => $vacancy->employment_type,
            'location' => $vacancy->location,
            'salary_min' => $vacancy->salary_min,
            'salary_max' => $vacancy->salary_max,
            'currency' => $vacancy->currency,
            'salary' => $vacancy->salaryOriginalBlock(),
            'relevance' => $relevance,
            'published_at' => $vacancy->published_at?->toIso8601String(),
        ];
    }

    /** Never a dead end (edge case): offer broader/related queries. */
    private function suggestions(): array
    {
        $popular = Vacancy::query()
            ->where('status', 'published')
            ->latest('published_at')
            ->limit(20)
            ->pluck('technologies')
            ->flatten()
            ->filter()
            ->countBy()
            ->sortDesc()
            ->keys()
            ->take(5)
            ->values()
            ->all();

        // Interface text in the active language (spec 005 FR-405); the popular
        // technology names that follow are data and stay as stored.
        $broader = __('Try a broader term, e.g. "developer"');

        return array_merge([$broader], $popular);
    }

    /** @return list<string> */
    private function terms(?string $query): array
    {
        if ($query === null || trim($query) === '') {
            return [];
        }

        return array_values(array_filter(preg_split('/[\s,\/]+/', trim($query)) ?: [], fn ($t) => mb_strlen($t) >= 2));
    }
}

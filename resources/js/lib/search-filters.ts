/** Pure helpers for the job search page: sort values, query params and the "/" shortcut (spec 011). */

export const SORT_VALUES = ['relevance', 'newest', 'salary'] as const;
export type SortValue = (typeof SORT_VALUES)[number];

/** Mirrors `SemanticSearch::normalizeSort`: anything unknown is relevance. */
export function normalizeSort(value: unknown): SortValue {
    return (SORT_VALUES as readonly unknown[]).includes(value) ? (value as SortValue) : 'relevance';
}

/** The applied `salary_min` query value as the NumberInput's value; empty for anything that is not a positive number. */
export function parseSalaryFrom(value: unknown): number | '' {
    const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
    return Number.isFinite(n) && n > 0 ? n : '';
}

export interface SearchState {
    q: string;
    seniority: string;
    work_type: string;
    employment_type: string;
    salary_min: number | '';
    sort: SortValue;
}

/** Query params for GET /jobs: only what is set; the default sort is left out. The page is never carried over. */
export function buildSearchParams(state: SearchState): Record<string, string | number> {
    const params: Record<string, string | number> = {};
    if (state.q) params.q = state.q;
    if (state.seniority) params.seniority = state.seniority;
    if (state.work_type) params.work_type = state.work_type;
    if (state.employment_type) params.employment_type = state.employment_type;
    if (state.salary_min !== '') params.salary_min = state.salary_min;
    if (state.sort !== 'relevance') params.sort = state.sort;
    return params;
}

/** A bare "/" pressed anywhere except inside an editable field. */
export function isSlashShortcut(event: KeyboardEvent): boolean {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return false;
    const target = event.target as { tagName?: string; isContentEditable?: boolean } | null;
    const tag = target?.tagName?.toUpperCase();
    return !(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable);
}

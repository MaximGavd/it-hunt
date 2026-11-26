/** Pure helpers for the job search page: sort values, query params and the "/" shortcut (spec 011). */

import { formatTag } from '@/lib/labels';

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

/** Up to two leading letters of a company name for the logo tile; `?` when there is no name. */
export function companyInitials(name: string | null | undefined): string {
    const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '?';
    return words
        .slice(0, 2)
        .map((word) => word.charAt(0).toUpperCase())
        .join('');
}

/** Skills and stack as card tags: duplicates (any case) dropped, first letter capital via `formatTag`, at most `limit`. */
export function resultTags(skills: string[] | null | undefined, technologies: string[] | null | undefined, limit: number): string[] {
    const seen = new Set<string>();
    const tags: string[] = [];
    for (const raw of [...(skills ?? []), ...(technologies ?? [])]) {
        const key = raw.trim().toLowerCase();
        if (key === '' || seen.has(key)) continue;
        seen.add(key);
        tags.push(formatTag(raw));
    }
    return tags.slice(0, Math.max(0, limit));
}

/** Query params for another page of the same search: every applied filter that has a value, the default sort left out, `page` only past the first. */
export function pageParams(applied: Record<string, unknown>, page: number): Record<string, string | number | boolean | string[]> {
    const params: Record<string, string | number | boolean | string[]> = {};
    for (const [key, value] of Object.entries(applied)) {
        const empty = value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
        if (empty || (key === 'sort' && value === 'relevance') || key === 'page') continue;
        params[key] = value as string | number | boolean | string[];
    }
    if (page > 1) params.page = page;
    return params;
}

/** Number of result pages; always at least one. */
export function pageCount(total: number, perPage: number): number {
    return perPage > 0 ? Math.max(1, Math.ceil(total / perPage)) : 1;
}

/** A bare "/" pressed anywhere except inside an editable field. */
export function isSlashShortcut(event: KeyboardEvent): boolean {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return false;
    const target = event.target as { tagName?: string; isContentEditable?: boolean } | null;
    const tag = target?.tagName?.toUpperCase();
    return !(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable);
}

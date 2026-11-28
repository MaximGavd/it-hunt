/** Pure helpers for the job search page: sort values, query params and the "/" shortcut (spec 011). */

import { type TranslateFn } from '@/lib/i18n';
import { formatTag, vacancyTagLabel } from '@/lib/labels';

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

/** Copy of the Jobs board that is not a data value: heading, hint, aside labels and notes. */
export function searchCopy(t: TranslateFn) {
    return {
        eyebrow: t('Job search'),
        titleLead: t('Find your next'),
        titleAccent: t('IT job'),
        hint: t('Job titles translated automatically'),
        matchingOn: t('Matching on'),
        skillsLabel: t('Skills & stack'),
        editProfile: t('Edit profile'),
        keywordNote: t('marks a keyword match — shown when the AI score is unavailable.'),
        salariesIn: t('Salaries in'),
        perMonth: t('month'),
    };
}

/**
 * The count line above the results: the counted label ("48 jobs") and what the order is based on.
 * "ranked by your match" only when a profile score ranks the list; "(keyword match)" when AI is off.
 */
export function resultsSummary(
    total: number,
    state: { ranked: boolean; keyword: boolean },
    t: TranslateFn,
    formatCount: (value: number) => string = String,
): { count: string; note: string | null } {
    const count = total === 1 ? t(':count job', { count: formatCount(total) }) : t(':count jobs', { count: formatCount(total) });
    if (total === 0) return { count, note: null };
    if (state.keyword) return { count, note: t('(keyword match)') };
    return { count, note: state.ranked ? t('ranked by your match') : null };
}

/** Employment values as the board words them on a card (the filter keeps its own short labels). */
function employmentTag(value: string, t: TranslateFn): string {
    switch (value) {
        case 'full':
            return t('Full-time');
        case 'part':
            return t('Part-time');
        default:
            return vacancyTagLabel(value, t);
    }
}

/** The three board tags of a card: seniority, work type, employment; each only when the vacancy has it. */
export function resultMetaTags(
    job: { seniority: string | null; work_type: string | null; employment_type: string | null },
    t: TranslateFn,
): string[] {
    return [
        job.seniority ? vacancyTagLabel(job.seniority, t) : null,
        job.work_type ? vacancyTagLabel(job.work_type, t) : null,
        job.employment_type ? employmentTag(job.employment_type, t) : null,
    ].filter((tag): tag is string => tag !== null);
}

/** The candidate's work types for the "Matching on" aside: translated, joined by a comma and a space ("Remote, Hybrid"). */
export function workTypesLabel(workTypes: string[] | null | undefined, t: TranslateFn): string {
    return (workTypes ?? []).map((value) => vacancyTagLabel(value, t)).join(', ');
}

/** Page numbers to draw: first, last and a window of three around the current page; `null` marks a gap of two or more. */
export function visiblePages(page: number, pages: number): (number | null)[] {
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);

    const start = Math.min(Math.max(page - 1, 1), pages - 2);
    const shown = new Set([1, pages, start, start + 1, start + 2]);
    // A gap of a single number is cheaper to draw than a "…".
    for (const edge of [2, pages - 1]) {
        if (shown.has(edge - 1) && shown.has(edge + 1)) shown.add(edge);
    }

    const sorted = [...shown].sort((a, b) => a - b);
    const out: (number | null)[] = [];
    sorted.forEach((n, i) => {
        if (i > 0 && n - sorted[i - 1] > 1) out.push(null);
        out.push(n);
    });

    return out;
}

/** A bare "/" pressed anywhere except inside an editable field. */
export function isSlashShortcut(event: KeyboardEvent): boolean {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return false;
    const target = event.target as { tagName?: string; isContentEditable?: boolean } | null;
    const tag = target?.tagName?.toUpperCase();
    return !(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable);
}

import { DASHBOARD_STAGES } from '@/lib/dashboard';
import { type TranslateFn } from '@/lib/i18n';
import { matchFactorLabel } from '@/lib/labels';

/** AI categories in filter order, best first. */
export const PIPELINE_CATEGORIES = ['excellent', 'strong', 'good', 'potential', 'weak', 'not_suitable'] as const;

export interface FunnelTile {
    stage: (typeof DASHBOARD_STAGES)[number];
    count: number;
}

export interface CategoryChip {
    category: (typeof PIPELINE_CATEGORIES)[number];
    count: number;
    active: boolean;
}

const countOf = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

/** The six funnel columns in pipeline order; a stage the server left out counts as zero. */
export function funnelTiles(funnel: Record<string, number> | null | undefined): FunnelTile[] {
    return DASHBOARD_STAGES.map((stage) => ({ stage, count: countOf(funnel?.[stage]) }));
}

/** The six category chips with their applicant counts and whether each is in the active filter. */
export function categoryChips(grouped: Record<string, number> | null | undefined, selected: string[] | null | undefined): CategoryChip[] {
    return PIPELINE_CATEGORIES.map((category) => ({
        category,
        count: countOf(grouped?.[category]),
        active: (selected ?? []).includes(category),
    }));
}

/** The selection after clicking a chip: adds the category, or removes it when it is already selected. */
export function toggleCategory(selected: string[] | null | undefined, category: string): string[] {
    const current = selected ?? [];

    return current.includes(category) ? current.filter((c) => c !== category) : [...current, category];
}

/** Query params for the pipeline URL: `category[]` and `sort`, left out when empty. */
export function pipelineParams(category: string[] | null | undefined, sort: string | null | undefined): Record<string, string | string[]> {
    const params: Record<string, string | string[]> = {};

    if (category && category.length > 0) params.category = category;
    if (sort) params.sort = sort;

    return params;
}

/** The open applicant: the chosen row, else the first row, else nothing. */
export function selectedApplicant<T extends { application_id: number }>(applicants: T[], id: number | null | undefined): T | null {
    return applicants.find((applicant) => applicant.application_id === id) ?? applicants[0] ?? null;
}

/** Stage actions apply until the application is closed. */
export function canAct(stage: string): boolean {
    return stage !== 'rejected' && stage !== 'hired';
}

interface ReasonSource {
    reason: string;
    reason_parts?: { strong: string[]; gap: string | null };
}

/**
 * The server's English reason rebuilt from its structured parts, in the active language.
 * Empty when there is nothing to say: an unscored applicant shows "Pending" and a keyword-scored one
 * shows the keyword label next to the score, so neither needs a sentence of its own.
 */
export function reasonText(applicant: ReasonSource, t: TranslateFn): string {
    if (applicant.reason === 'Not scored yet.') return '';

    const strong = applicant.reason_parts?.strong ?? [];
    const gap = applicant.reason_parts?.gap ?? null;
    const parts = [
        strong.length > 0 ? t('Strong on :factors', { factors: strong.map((name) => matchFactorLabel(name, t)).join(', ') }) : null,
        gap !== null ? t('Weak on :factors', { factors: matchFactorLabel(gap, t) }) : null,
    ].filter((part): part is string => part !== null);

    return parts.length > 0 ? parts.join(' · ') : t('No factor stands out.');
}

/** Sorts the pipeline endpoint accepts (`sort` query param), best match first. */
export const PIPELINE_SORTS = ['score_desc', 'date', 'stage'] as const;

/** Height in px of the funnel track on the Pipeline board. */
const FUNNEL_TRACK = 44;

/** Funnel bar height in px: the count against the largest stage over the 44 px track, never under 4 px. */
export function funnelBarHeight(count: number, max: number): number {
    return Math.max(4, max > 0 ? Math.round((count / max) * FUNNEL_TRACK) : 0);
}

const FUNNEL_COLORS: Record<string, string> = {
    applied: '#45454f',
    screening: '#3e82ff',
    interview: '#2dd4a4',
    offer: '#f5b544',
    hired: '#7dd87f',
    rejected: '#34343f',
};

/** Bar colour of a funnel stage on the board; an unknown stage reads as applied. */
export function funnelColor(stage: string): string {
    return FUNNEL_COLORS[stage] ?? FUNNEL_COLORS.applied;
}

const APPLICANT_TONES = [
    { background: '#1f2a44', color: '#8db5ff' },
    { background: '#16302b', color: '#6ee7c8' },
    { background: '#3a2420', color: '#ffb199' },
    { background: '#2b2440', color: '#c4b5fd' },
    { background: '#2e2a1a', color: '#f5d06b' },
    { background: '#22222b', color: '#c9c9d1' },
];

/** Initials-avatar colours of the board, picked from the name so an applicant keeps one colour across filters. */
export function applicantTone(name: string | null | undefined): { background: string; color: string } {
    const hash = Array.from(name ?? '').reduce((sum, char) => (sum * 31 + (char.codePointAt(0) ?? 0)) % 100003, 7);

    return APPLICANT_TONES[hash % APPLICANT_TONES.length];
}

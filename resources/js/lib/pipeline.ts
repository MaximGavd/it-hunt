import { DASHBOARD_STAGES } from '@/lib/dashboard';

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

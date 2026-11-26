import { categoryColor, categoryForScore } from '@/lib/labels';

/** Tint of the status chip on the Vacancies board: published green, closed muted, draft (and anything else) grey. */
export function vacancyStatusTone(status: string | null | undefined): { background: string; color: string } {
    switch (status) {
        case 'published':
            return { background: 'rgba(45,212,164,0.12)', color: '#2dd4a4' };
        case 'closed':
            return { background: '#1a1a20', color: '#9a9aa6' };
        default:
            return { background: '#22222b', color: '#c9c9d1' };
    }
}

export interface RowActions {
    pipeline: boolean;
    publish: boolean;
    close: boolean;
}

/**
 * Which buttons a row carries. The board hides Pipeline on a draft and offers Publish on a draft and Close on a
 * published vacancy. A closed vacancy keeps Publish: the server reopens it, so the action stays reachable.
 */
export function rowActions(status: string | null | undefined): RowActions {
    return { pipeline: status !== 'draft', publish: status !== 'published', close: status === 'published' };
}

/** Colour of the top-match figure: the match scale while the vacancy is open, grey once closed, muted when there is none. */
export function topMatchColor(status: string | null | undefined, score: number | null | undefined): string {
    if (score === null || score === undefined) return '#8b8b96';

    return status === 'closed' ? '#9a9aa6' : categoryColor(categoryForScore(score));
}

/** A count cell: the board draws a dash for a draft that has nothing yet. */
export function countCell(status: string | null | undefined, count: number, format: (value: number) => string): string {
    return status === 'draft' && count === 0 ? '—' : format(count);
}

/** The line under a title: the parts that exist, joined with the board's middle dot. */
export function metaLine(parts: Array<string | null | undefined>): string {
    return parts.filter((part): part is string => typeof part === 'string' && part !== '').join(' · ');
}

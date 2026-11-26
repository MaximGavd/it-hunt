import { intlLocale } from '@/lib/i18n';

/** Pipeline stages in the order the dashboard bar draws them. */
export const DASHBOARD_STAGES = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected'] as const;

/** Stages an application can still move out of: everything except hired and rejected. */
const ACTIVE_STAGES = ['applied', 'screening', 'interview', 'offer'] as const;

export type ApplicationCounts = Partial<Record<(typeof DASHBOARD_STAGES)[number], number>>;

export interface StageSegment {
    stage: (typeof DASHBOARD_STAGES)[number];
    count: number;
    /** Share of all applications, 0 to 100. */
    percent: number;
}

/** First word of a full name, for the greeting. */
export function firstName(name: string | null | undefined): string {
    return (name ?? '').trim().split(/\s+/)[0] ?? '';
}

export function totalApplications(counts: ApplicationCounts): number {
    return DASHBOARD_STAGES.reduce((sum, stage) => sum + (counts[stage] ?? 0), 0);
}

/** Applications still in progress (applied, screening, interview, offer). */
export function activeApplications(counts: ApplicationCounts): number {
    return ACTIVE_STAGES.reduce((sum, stage) => sum + (counts[stage] ?? 0), 0);
}

/** Stages that have applications, in pipeline order, each with its share of the total. */
export function stageSegments(counts: ApplicationCounts): StageSegment[] {
    const total = totalApplications(counts);

    if (total === 0) return [];

    return DASHBOARD_STAGES.filter((stage) => (counts[stage] ?? 0) > 0).map((stage) => ({
        stage,
        count: counts[stage] ?? 0,
        percent: ((counts[stage] ?? 0) / total) * 100,
    }));
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 24 * 3600],
    ['month', 30 * 24 * 3600],
    ['day', 24 * 3600],
    ['hour', 3600],
    ['minute', 60],
];

/** "3 hours ago" in the active language; an unparseable date gives an empty string. */
export function relativeTime(value: string | Date, now: Date, locale: string | undefined): string {
    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) return '';

    const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
    const formatter = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: 'auto' });

    for (const [unit, size] of UNITS) {
        if (Math.abs(seconds) >= size) {
            return formatter.format(Math.trunc(seconds / size), unit);
        }
    }

    return formatter.format(0, 'second');
}

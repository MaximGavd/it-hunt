import { intlLocale, type TranslateFn } from '@/lib/i18n';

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

/** "Good morning, Ana" (board greeting): morning before noon, afternoon before six, evening after. */
export function dashboardGreeting(hour: number, name: string, t: TranslateFn): string {
    if (hour >= 5 && hour < 12) return t('Good morning, :name', { name });
    if (hour >= 12 && hour < 18) return t('Good afternoon, :name', { name });

    return t('Good evening, :name', { name });
}

export interface NotificationsBell {
    showDot: boolean;
    label: string;
}

/** Top-bar bell: the red dot shows only when an employer message is already on the page; the label states how many. */
export function notificationsBell(messageCount: number, t: TranslateFn): NotificationsBell {
    const count = Math.max(0, messageCount);

    // One translation key: the shared catalogue has a byte budget (NFR-400).
    return { showDot: count > 0, label: t('Notifications: :count', { count }) };
}

export interface UpdateChip {
    label: string;
    tone: 'success' | 'destructive' | 'info';
}

/** Chip of an employer message on the dashboard: invite green, rejection red, anything else blue. */
export function updateChip(type: string | null | undefined, t: TranslateFn): UpdateChip {
    switch (type) {
        case 'application.invite':
            return { label: t('Invite to interview'), tone: 'success' };
        case 'application.reject':
            return { label: t('Rejected'), tone: 'destructive' };
        default:
            return { label: t('Message'), tone: 'info' };
    }
}

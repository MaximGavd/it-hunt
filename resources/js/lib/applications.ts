import { type TranslateFn } from '@/lib/i18n';

/** Pure helpers for the My applications page (spec 017). */

export type ApplicationTab = 'active' | 'closed';

export function applicationEmptyLabel(total: number, tab: ApplicationTab, t: TranslateFn): string {
    if (total === 0) return t('No applications yet.');
    return tab === 'active' ? t('No active applications.') : t('No closed applications.');
}

interface ClosableApplication {
    stage: string;
    vacancy: { status: string | null };
}

/** Up to two initials from the first two words of a name; empty for a missing or blank name. */
export function initials(name: string | null | undefined): string {
    return (name ?? '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => Array.from(word)[0].toLocaleUpperCase())
        .join('');
}

const STEPS = ['applied', 'screening', 'interview', 'offer', 'hired'] as const;

export interface ProgressStep {
    /** The step's own stage, or `rejected` for the step a rejected application stops at. */
    stage: (typeof STEPS)[number] | 'rejected';
    /** `passed` is a grey bar before the rejection; `rejected` is the grey bar that carries the "Rejected" label. */
    state: 'done' | 'current' | 'upcoming' | 'passed' | 'rejected';
}

/**
 * The five bars of the My applications board. A rejected application is grey up to and including the step
 * that reads "Rejected": the stage it reached, or the second step when none is known (the board's own sample).
 */
export function progressSteps(stage: string | null | undefined, reachedStage?: string | null): ProgressStep[] {
    const order: readonly string[] = STEPS;
    const current = order.indexOf(stage ?? '');
    const reached = order.indexOf(reachedStage ?? '');
    const rejectedAt = reached >= 0 ? Math.max(1, reached) : 1;

    return STEPS.map((step, index): ProgressStep => {
        if (stage === 'rejected') {
            if (index < rejectedAt) return { stage: step, state: 'passed' };
            return index === rejectedAt ? { stage: 'rejected', state: 'rejected' } : { stage: step, state: 'upcoming' };
        }

        return { stage: step, state: current < 0 || index > current ? 'upcoming' : index === current ? 'current' : 'done' };
    });
}

/** Tint of the stage chip on an application card: applied grey, screening blue, interview and hired green, offer amber. */
export function stageChipTone(stage: string | null | undefined): { background: string; color: string } {
    switch (stage) {
        case 'screening':
            return { background: 'rgba(62,130,255,0.14)', color: '#8db5ff' };
        case 'interview':
        case 'hired':
            return { background: 'rgba(45,212,164,0.12)', color: '#2dd4a4' };
        case 'offer':
            return { background: 'rgba(245,181,68,0.14)', color: '#f5b544' };
        case 'rejected':
            return { background: '#1c1c25', color: '#9a9aa6' };
        default:
            return { background: '#2a2a34', color: '#c9c9d1' };
    }
}

/** Closed means rejected, hired, or an application to a closed vacancy. */
export function isClosedApplication(application: ClosableApplication): boolean {
    return application.stage === 'rejected' || application.stage === 'hired' || application.vacancy.status === 'closed';
}

export function filterApplications<T extends ClosableApplication>(applications: T[], tab: ApplicationTab): T[] {
    return applications.filter((application) => isClosedApplication(application) === (tab === 'closed'));
}

export function applicationTabCounts(applications: ClosableApplication[]): Record<ApplicationTab, number> {
    const closed = applications.filter(isClosedApplication).length;

    return { active: applications.length - closed, closed };
}

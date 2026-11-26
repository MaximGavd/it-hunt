/** Pure helpers for the My applications page (spec 017). */

export type ApplicationTab = 'active' | 'closed';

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

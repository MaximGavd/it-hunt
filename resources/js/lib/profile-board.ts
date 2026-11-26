import { type TranslateFn } from '@/lib/i18n';

/** The saved fields the checklist on the My profile board reads. */
export interface ChecklistSource {
    headline?: string | null;
    bio?: string | null;
    skills?: string[] | null;
    technologies?: string[] | null;
    salary_min?: number | null;
    salary_max?: number | null;
    work_types?: string[] | null;
    github_url?: string | null;
    linkedin_url?: string | null;
    portfolio_url?: string | null;
}

export interface ChecklistRow {
    id: 'about' | 'stack' | 'pay' | 'link';
    label: string;
    done: boolean;
}

/** The work types a candidate can prefer, in the order the server stores them. */
export const WORK_TYPES = ['remote', 'hybrid', 'office'] as const;

/** Flip one work type in the selection; the result keeps the stored order (remote, hybrid, office). */
export function toggleWorkType(selected: readonly string[], value: string): string[] {
    const next = new Set(selected);

    if (!next.delete(value)) next.add(value);

    return WORK_TYPES.filter((type) => next.has(type));
}

/** Number of fields the server counts for the profile strength (`ProfileStrength::FIELDS`). */
const STRENGTH_FIELDS = 6;

const filled = (value: string | null | undefined) => (value ?? '').trim() !== '';

/** The four rows under the strength ring, ticked from the saved profile. */
export function strengthChecklist(profile: ChecklistSource | null | undefined, t: TranslateFn): ChecklistRow[] {
    const p = profile ?? {};

    return [
        { id: 'about', label: t('Headline and about'), done: filled(p.headline) && filled(p.bio) },
        { id: 'stack', label: t('Skills and stack'), done: (p.skills ?? []).length > 0 && (p.technologies ?? []).length > 0 },
        {
            id: 'pay',
            label: t('Salary and work type'),
            done: ((p.salary_min ?? 0) > 0 || (p.salary_max ?? 0) > 0) && (p.work_types ?? []).length > 0,
        },
        { id: 'link', label: t('Portfolio link'), done: [p.portfolio_url, p.github_url, p.linkedin_url].some(filled) },
    ];
}

/** The line under "Profile strength": how many of the six strength fields are still empty. */
export function strengthSummary(percent: number, t: TranslateFn): string {
    const left = STRENGTH_FIELDS - Math.round((percent * STRENGTH_FIELDS) / 100);

    if (left <= 0) return t('Profile complete');
    if (left === 1) return t('One step from complete');

    return t(':count steps from complete', { count: left });
}

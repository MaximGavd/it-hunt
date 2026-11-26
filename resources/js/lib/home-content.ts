/**
 * Static content of the Home page (spec 010 phase 1). The chip lists are fixed by the page
 * card; the sample pipeline is invented data and the page labels it as a preview. Every
 * visible string goes through `t()` with a literal key so the catalogue check sees it.
 */
import { type TranslateFn } from '@/lib/i18n';
import { categoryForScore, stageLabel, type MatchCategory } from '@/lib/labels';
import { type SalaryOriginal } from '@/lib/use-display-salary';

/** Search terms offered under the hero search bar. They are search terms, not translated. */
export const HOME_TRY_TERMS = ['React', 'DevOps', 'QA', 'Data', 'Mobile'] as const;

/** The fixed "Browse by role" list. The English term is the search query. */
export const HOME_ROLES = [
    'Frontend',
    'Backend',
    'Full-stack',
    'DevOps',
    'QA',
    'Data & ML',
    'Mobile',
    'UI/UX Design',
    'Product & PM',
    'Security',
] as const;

export interface RoleChip {
    term: string;
    label: string;
    href: string;
}

/** `/jobs?q=<term>` with the term URL-encoded. */
export function homeSearchHref(term: string): string {
    return `/jobs?q=${encodeURIComponent(term)}`;
}

function roleLabel(role: (typeof HOME_ROLES)[number], t: TranslateFn): string {
    switch (role) {
        case 'Frontend':
            return t('Frontend');
        case 'Backend':
            return t('Backend');
        case 'Full-stack':
            return t('Full-stack');
        case 'DevOps':
            return t('DevOps');
        case 'QA':
            return t('QA');
        case 'Data & ML':
            return t('Data & ML');
        case 'Mobile':
            return t('Mobile');
        case 'UI/UX Design':
            return t('UI/UX Design');
        case 'Product & PM':
            return t('Product & PM');
        case 'Security':
            return t('Security');
    }
}

export function roleChips(t: TranslateFn): RoleChip[] {
    return HOME_ROLES.map((role) => ({ term: role, label: roleLabel(role, t), href: homeSearchHref(role) }));
}

/** One card of the "ranked for you" row, as `HomePageController` sends it. `match` is null for a guest. */
export interface FeaturedVacancy {
    id: number;
    slug: string;
    title: string;
    company: { name: string | null; slug: string | null };
    seniority: string | null;
    work_type: string | null;
    location: string | null;
    salary: { original: SalaryOriginal } | null;
    match: FeaturedMatch | null;
}

export interface FeaturedMatch {
    score: number;
    category: string;
    reason: string;
    is_ai: boolean;
}

export interface MatchingStep {
    number: string;
    title: string;
    body: string;
}

export function matchingSteps(t: TranslateFn): MatchingStep[] {
    return [
        {
            number: '01',
            title: t('Build your profile'),
            body: t('Add your skills, seniority, languages and salary expectations once. Your CV is optional.'),
        },
        {
            number: '02',
            title: t('Get a score for every vacancy'),
            body: t('We compare your profile with each vacancy and show a match score with the reasons behind it.'),
        },
        {
            number: '03',
            title: t('Apply with context'),
            body: t('Employers see the same score and reasons, so a good fit is noticed first.'),
        },
    ];
}

export interface SamplePipelineRow {
    name: string;
    role: string;
    score: number;
    category: MatchCategory | null;
    stage: string;
}

/** Invented candidates for the employer preview. Not real data. */
export function samplePipeline(t: TranslateFn): SamplePipelineRow[] {
    const rows = [
        { name: 'Alex M.', role: t('Frontend'), score: 92, stage: 'interview' },
        { name: 'Dana P.', role: t('Frontend'), score: 81, stage: 'screening' },
        { name: 'Ion C.', role: t('Frontend'), score: 64, stage: 'applied' },
    ];

    return rows.map((row) => ({
        name: row.name,
        role: row.role,
        score: row.score,
        category: categoryForScore(row.score),
        stage: stageLabel(row.stage, t),
    }));
}

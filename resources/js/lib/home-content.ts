/**
 * Static content of the Home page (spec 010 phase 1, board fidelity in spec 024 phase 3). The
 * wording is copied from `docs/design-reference/boards/Main.dc.html`; the chip lists are fixed
 * by the page card; the sample pipeline is invented data and the page labels it as a preview.
 * Every visible string goes through `t()` with a literal key so the catalogue check sees it.
 */
import { type TranslateFn } from '@/lib/i18n';
import { categoryForScore, type MatchCategory } from '@/lib/labels';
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
    company: { name: string | null; slug: string | null; verified: boolean };
    seniority: string | null;
    work_type: string | null;
    employment_type: string | null;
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

/**
 * The hero headline in three parts. The board capitalises the first word, so the
 * first part is upper-cased after translation; the translation keys stay as they were.
 */
export function heroHeadline(t: TranslateFn): { lead: string; accent: string; tail: string } {
    const lead = t('finding the');

    return { lead: lead.charAt(0).toUpperCase() + lead.slice(1), accent: t('right company'), tail: t('is easier than ever.') };
}

/** Copy of the Home board outside the repeated lists: hero, section eyebrows and headings, support block. */
export function homeCopy(t: TranslateFn) {
    return {
        eyebrow: t('AI matching · Free for candidates'),
        lead: t('IT-Hunt reads your skills, stack and languages, then ranks every IT vacancy in Moldova by how well it fits you.'),
        searchLabel: t('Search jobs'),
        searchPlaceholder: t('Try “senior React, remote”'),
        region: t('All Moldova'),
        searchJobs: t('Search jobs'),
        tryLabel: t('Try:'),
        feedEyebrow: t('01 — Your feed'),
        feedTitle: t('Every vacancy, ranked for you.'),
        feedLead: t('A match score on every job, with the reason behind it. No more guessing which listing is worth your time.'),
        seeAllJobs: t('See all jobs'),
        howEyebrow: t('02 — How matching works'),
        howTitle: t('Three steps. One of them is optional.'),
        employersEyebrow: t('03 — For employers'),
        employersTitle: t('Hire with the shortlist already sorted.'),
        employersLead: t(
            'Every applicant arrives with a match score against your vacancy. Filter by category, move people forward, and reply with your own templates in one click.',
        ),
        postVacancy: t('Post a vacancy'),
        seePipeline: t('See the pipeline'),
        pipelinePreview: t('Pipeline preview'),
        pipelineTitle: t('Senior Frontend Engineer'),
        pipelineMeta: t('24 applicants · sorted by match'),
        guest: t('Guest'),
        samplePreview: t('Sample preview, not real candidates'),
        browseTitle: t('Browse by role'),
        browseNote: t('Job titles translated automatically · EN · RO · RU'),
        supportTitle: t('Support us'),
        supportBody: t('IT-Hunt stays free for candidates. Sponsors keep it that way.'),
        sponsor: t('Become a sponsor / hero'),
    };
}

/** The "Plain language works" line under the hero search: what a free-text query turns into. */
export function parseDemo(t: TranslateFn) {
    return {
        lead: t('Plain language works.'),
        example: t('“senior react remote” becomes'),
        tokens: [t('Senior'), t('React'), t('Remote')],
    };
}

export function employerBullets(t: TranslateFn): string[] {
    return [
        t('AI-ranked pipeline with notes for your team'),
        t('One-click invites, requests and declines'),
        t('Verified company badge candidates can trust'),
    ];
}

export interface SkillChip {
    label: string;
    accent: boolean;
}

export interface FactorRow {
    label: string;
    value: number;
    /** Green bar; false is the amber one. */
    good: boolean;
}

/** What the small illustration inside a step card shows. Static sample content, never real data. */
export type StepMockup =
    | { kind: 'skills'; chips: SkillChip[]; add: string }
    | { kind: 'factors'; rows: FactorRow[] }
    | { kind: 'apply'; email: string; file: string; action: string };

export interface MatchingStep {
    number: string;
    title: string;
    body: string;
    mockup: StepMockup;
}

export function matchingSteps(t: TranslateFn): MatchingStep[] {
    return [
        {
            number: '01',
            title: t('Tell us what you do'),
            body: t('Skills, stack, languages and seniority. Two minutes, and every search gets smarter.'),
            mockup: {
                kind: 'skills',
                chips: [
                    { label: t('React'), accent: true },
                    { label: t('TypeScript'), accent: true },
                    { label: t('Node.js'), accent: true },
                    { label: t('English'), accent: false },
                    { label: t('Romanian'), accent: false },
                ],
                add: t('+ add skill'),
            },
        },
        {
            number: '02',
            title: t('See why a job fits'),
            body: t('Each score breaks down into skills, stack, languages and seniority, so you know what to brush up on.'),
            mockup: {
                kind: 'factors',
                rows: [
                    { label: t('Skills'), value: 90, good: true },
                    { label: t('Stack'), value: 85, good: true },
                    { label: t('Languages'), value: 100, good: true },
                    { label: t('Seniority'), value: 70, good: false },
                ],
            },
        },
        {
            number: '03',
            title: t('Apply in one step'),
            body: t('No account needed — just your email and resume. Create a profile later if you want the match.'),
            mockup: { kind: 'apply', email: 'you@example.com', file: 'resume.pdf', action: t('Apply') },
        },
    ];
}

export interface SamplePipelineRow {
    name: string;
    skills: string;
    score: number;
    category: MatchCategory | null;
    guest: boolean;
}

/** Invented candidates for the employer preview. Not real data. */
export function samplePipeline(t: TranslateFn): SamplePipelineRow[] {
    // Names and skills are sample data and stay as written; only the "yrs" unit is interface text.
    const rows = [
        { name: 'Mihai Ciobanu', stack: 'React · TypeScript', years: 6, score: 96, guest: false },
        { name: 'Elena Popescu', stack: 'Vue · TypeScript', years: 5, score: 84, guest: false },
        { name: 'Andrei Guțu', stack: 'Angular · JavaScript', years: 3, score: 58, guest: true },
    ];

    return rows.map((row) => ({
        name: row.name,
        skills: `${row.stack} · ${row.years} ${t('yrs')}`,
        score: row.score,
        category: categoryForScore(row.score),
        guest: row.guest,
    }));
}

export interface AvatarTone {
    background: string;
    color: string;
}

const AVATAR_TONES: AvatarTone[] = [
    { background: '#1F2A44', color: '#8DB5FF' },
    { background: '#3A2420', color: '#FFB199' },
    { background: '#2B2440', color: '#C4B5FD' },
    { background: '#14302B', color: '#2DD4A4' },
];

/** Initials-avatar colours of the board, cycled by position. */
export function avatarTone(index: number): AvatarTone {
    return AVATAR_TONES[((index % AVATAR_TONES.length) + AVATAR_TONES.length) % AVATAR_TONES.length];
}

/** Stable logo-tile colours per company: the same name always lands on the same tone. */
export function companyTone(name: string | null): AvatarTone {
    let hash = 0;
    for (const char of name ?? '') hash = (hash * 31 + char.charCodeAt(0)) >>> 0;

    return avatarTone(hash);
}

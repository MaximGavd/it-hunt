import {
    applicationEmptyLabel,
    applicationTabCounts,
    filterApplications,
    initials,
    isClosedApplication,
    progressSteps,
    stageChipTone,
} from '@/lib/applications';
import { DEFAULT_REGISTER_ROLE, loginBrandCopy, loginCopy, registerBrandCopy, registerCopy, registerEmployerBrandCopy } from '@/lib/auth-content';
import { companyPreview, companyWebsiteHost, companyWording, verificationTimeline } from '@/lib/company-form';
import {
    activeApplications,
    dashboardGreeting,
    firstName,
    notificationsBell,
    relativeTime,
    stageSegments,
    totalApplications,
    updateChip,
} from '@/lib/dashboard';
import {
    avatarTone,
    employerBullets,
    heroHeadline,
    HOME_ROLES,
    HOME_TRY_TERMS,
    homeCopy,
    homeSearchHref,
    matchingSteps,
    parseDemo,
    samplePipeline,
} from '@/lib/home-content';
import { translate, type Translations } from '@/lib/i18n';
import { addChips, nextSegmentIndex, removeLastChip } from '@/lib/input-logic';
import {
    applicationNotificationLabel,
    categoryColor,
    categoryForScore,
    factorColor,
    matchCategoryLabel,
    matchFactorDescription,
    matchFactorLabel,
    messageTypeLabel,
    stageLabel,
    STEP_STAGES,
    stepStates,
    vacancyStatusLabel,
    verificationStatusLabel,
} from '@/lib/labels';
import {
    applicantTone,
    canAct,
    categoryChips,
    funnelBarHeight,
    funnelColor,
    funnelTiles,
    PIPELINE_SORTS,
    pipelineParams,
    reasonText,
    selectedApplicant,
    toggleCategory,
} from '@/lib/pipeline';
import { strengthChecklist, strengthSummary, toggleWorkType } from '@/lib/profile-board';
import {
    buildSearchParams,
    companyInitials,
    isSlashShortcut,
    normalizeSort,
    pageCount,
    pageParams,
    parseSalaryFrom,
    resultMetaTags,
    resultsSummary,
    resultTags,
    searchCopy,
    visiblePages,
    workTypesLabel,
} from '@/lib/search-filters';
import { activeSettingsTab, settingsCopy, settingsTabs } from '@/lib/settings-tabs';
import {
    footerGroups,
    footerLegal,
    footerTagline,
    headerAction,
    headerNav,
    isNavActive,
    profileStrengthPercent,
    settingsChipText,
    settingsHint,
    settingsRows,
    sidebarAvatarTone,
    sidebarGroups,
    sidebarRoleLabel,
    userInitials,
} from '@/lib/shell-nav';
import { fillPlaceholders, SAMPLE_VACANCY, templateOrder, templatePreview, templatesWording, templateTag, templateTone } from '@/lib/templates';
import { countCell, metaLine, rowActions, topMatchColor, vacancyStatusTone } from '@/lib/vacancies-board';
import {
    applyPanelState,
    boardTags,
    conditionGroups,
    factorNotes,
    headerTags,
    salaryTermsText,
    skillMarks,
    vacancyTermRows,
    type VacancyCondition,
    type VacancyTerms,
} from '@/lib/vacancy-detail';
import { buildVacancyPayload, type VacancyFormValues } from '@/lib/vacancy-form';
import { matchingCheckCopy, matchingChecks, previewSalary, previewTags } from '@/lib/vacancy-preview';
import { describe, expect, it } from 'vitest';

const ro: Translations = {
    Screening: 'Preselecție',
    'Not suitable': 'Nepotrivit',
    Skills: 'Competențe',
    Published: 'Publicat',
    Pending: 'În așteptare',
};

const t = (key: string) => translate(ro, key);

describe('signed-in enum labels (spec 005, FR-441)', () => {
    it('renders stage, category, factor and status values from the active catalogue', () => {
        expect(stageLabel('screening', t)).toBe('Preselecție');
        expect(matchCategoryLabel('not_suitable', t)).toBe('Nepotrivit');
        expect(matchFactorLabel('skills', t)).toBe('Competențe');
        expect(vacancyStatusLabel('published', t)).toBe('Publicat');
        expect(verificationStatusLabel('pending', t)).toBe('În așteptare');
    });

    it('falls back to the English label when the catalogue has no entry (FR-404)', () => {
        expect(stageLabel('interview', t)).toBe('Interview');
        expect(vacancyStatusLabel('draft', t)).toBe('Draft');
        expect(matchCategoryLabel('excellent', t)).toBe('Excellent');
    });

    it('never shows a raw identifier for a known value or an empty label for an unknown one', () => {
        expect(stageLabel('not_a_stage', t)).toBe('Not a stage');
        expect(matchFactorLabel('experience_fit', t)).toBe('Experience fit');
        expect(stageLabel(null, t)).toBe('');
    });
});

describe('matchFactorDescription', () => {
    const echo = (key: string) => key;
    const factors = ['skills', 'stack', 'languages', 'seniority'];

    it('gives each of the four match factors its own one-line description', () => {
        const texts = factors.map((factor) => matchFactorDescription(factor, echo));
        for (const text of texts) {
            expect(text.length).toBeGreaterThan(10);
            expect(text.endsWith('.')).toBe(true);
        }
        expect(new Set(texts).size).toBe(4);
    });

    it('returns an empty string for an unknown factor', () => {
        expect(matchFactorDescription('unknown', echo)).toBe('');
    });
});

describe('categoryForScore (same bands as MatchResult::categoryFor)', () => {
    it.each([
        [100, 'excellent'],
        [90, 'excellent'],
        [89, 'strong'],
        [80, 'strong'],
        [79, 'good'],
        [70, 'good'],
        [69, 'potential'],
        [55, 'potential'],
        [54, 'weak'],
        [40, 'weak'],
        [39, 'not_suitable'],
        [0, 'not_suitable'],
    ])('maps %i to %s', (score, category) => {
        expect(categoryForScore(score)).toBe(category);
    });

    it('returns null when there is no usable score', () => {
        expect(categoryForScore(null)).toBeNull();
        expect(categoryForScore(undefined)).toBeNull();
        expect(categoryForScore(Number.NaN)).toBeNull();
    });

    it('clamps out-of-range scores', () => {
        expect(categoryForScore(140)).toBe('excellent');
        expect(categoryForScore(-5)).toBe('not_suitable');
    });
});

describe('categoryColor', () => {
    it('maps each category to its match-scale variable', () => {
        expect(categoryColor('excellent')).toBe('var(--match-excellent)');
        expect(categoryColor('strong')).toBe('var(--match-strong)');
        expect(categoryColor('good')).toBe('var(--match-good)');
        expect(categoryColor('potential')).toBe('var(--match-potential)');
        expect(categoryColor('weak')).toBe('var(--match-weak)');
        expect(categoryColor('not_suitable')).toBe('var(--match-none)');
    });

    it('falls back to the neutral colour for unknown, empty or missing categories', () => {
        expect(categoryColor('bogus')).toBe('var(--match-none)');
        expect(categoryColor(null)).toBe('var(--match-none)');
        expect(categoryColor(undefined)).toBe('var(--match-none)');
    });
});

describe('factorColor', () => {
    it.each([
        [1, 'var(--success)'],
        [0.85, 'var(--success)'],
        [0.84, 'var(--match-strong)'],
        [0.7, 'var(--match-strong)'],
        [0.69, 'var(--match-potential)'],
        [0.55, 'var(--match-potential)'],
        [0.54, 'var(--match-weak)'],
        [0, 'var(--match-weak)'],
    ])('colours %f as %s', (value, color) => {
        expect(factorColor(value)).toBe(color);
    });

    it('treats a non-finite value as weak', () => {
        expect(factorColor(Number.NaN)).toBe('var(--match-weak)');
    });
});

describe('addChips (ChipInput)', () => {
    it('adds a trimmed tag', () => {
        expect(addChips(['php'], '  react ')).toEqual(['php', 'react']);
    });

    it('splits a comma-separated draft into several tags', () => {
        expect(addChips([], 'php, laravel,,  vue ')).toEqual(['php', 'laravel', 'vue']);
    });

    it('ignores empty drafts', () => {
        expect(addChips(['php'], '   ')).toEqual(['php']);
        expect(addChips(['php'], ',')).toEqual(['php']);
    });

    it('skips duplicates, case-insensitively, keeping the first spelling', () => {
        expect(addChips(['PHP'], 'php, go, GO')).toEqual(['PHP', 'go']);
    });

    it('does not mutate its input', () => {
        const tags = ['php'];
        addChips(tags, 'go');
        expect(tags).toEqual(['php']);
    });
});

describe('removeLastChip', () => {
    it('drops the last tag', () => {
        expect(removeLastChip(['a', 'b'])).toEqual(['a']);
    });

    it('leaves an empty list empty', () => {
        expect(removeLastChip([])).toEqual([]);
    });
});

describe('nextSegmentIndex (SegmentedControl)', () => {
    it('moves right and wraps', () => {
        expect(nextSegmentIndex('ArrowRight', 0, 3)).toBe(1);
        expect(nextSegmentIndex('ArrowDown', 2, 3)).toBe(0);
    });

    it('moves left and wraps', () => {
        expect(nextSegmentIndex('ArrowLeft', 1, 3)).toBe(0);
        expect(nextSegmentIndex('ArrowUp', 0, 3)).toBe(2);
    });

    it('jumps with Home and End', () => {
        expect(nextSegmentIndex('Home', 2, 4)).toBe(0);
        expect(nextSegmentIndex('End', 0, 4)).toBe(3);
    });

    it('returns null for other keys or an empty list', () => {
        expect(nextSegmentIndex('a', 0, 3)).toBeNull();
        expect(nextSegmentIndex('ArrowRight', 0, 0)).toBeNull();
    });
});

describe('stepStates (StepTrack)', () => {
    const states = (stage: string | null | undefined, reached?: string | null) => stepStates(stage, reached).map((step) => step.state);
    const allUpcoming = ['upcoming', 'upcoming', 'upcoming', 'upcoming', 'upcoming'];

    it('lists the five stages in order', () => {
        expect(STEP_STAGES).toEqual(['applied', 'screening', 'interview', 'offer', 'hired']);
    });

    it('marks earlier steps done, the current step current and later steps upcoming', () => {
        expect(states('interview')).toEqual(['done', 'done', 'current', 'upcoming', 'upcoming']);
        expect(states('applied')).toEqual(['current', 'upcoming', 'upcoming', 'upcoming', 'upcoming']);
    });

    it('treats hired as the final current step', () => {
        expect(states('hired')).toEqual(['done', 'done', 'done', 'done', 'current']);
    });

    it('marks the step where a rejected application stopped', () => {
        expect(states('rejected', 'interview')).toEqual(['done', 'done', 'rejected', 'upcoming', 'upcoming']);
    });

    it('rejects at the first step when the reached stage is missing or unknown', () => {
        expect(states('rejected')).toEqual(['rejected', 'upcoming', 'upcoming', 'upcoming', 'upcoming']);
        expect(states('rejected', 'nonsense')).toEqual(['rejected', 'upcoming', 'upcoming', 'upcoming', 'upcoming']);
    });

    it('leaves every step upcoming for an unknown stage', () => {
        expect(states('mystery')).toEqual(allUpcoming);
        expect(states(null)).toEqual(allUpcoming);
    });
});

describe('shell header and footer (spec 008 phase 1)', () => {
    const identity = (key: string) => key;

    it('shows Join us to a guest and Profile to a signed-in user, never both', () => {
        expect(headerAction(null, identity)).toEqual({ kind: 'join', label: 'Join us', href: '/register' });
        expect(headerAction(undefined, identity)).toMatchObject({ kind: 'join' });
        expect(headerAction({ id: 1 }, identity)).toEqual({ kind: 'profile', label: 'Profile', href: '/dashboard' });
    });

    it('translates labels through t()', () => {
        expect(headerAction(null, () => 'X').label).toBe('X');
        expect(headerNav(() => 'X').every((link) => link.label === 'X')).toBe(true);
    });

    it('lists the three primary header links', () => {
        expect(headerNav(identity).map((link) => link.label)).toEqual(['Find jobs', 'For employers', 'How matching works']);
        expect(headerNav(identity)[0].href).toBe('/jobs');
    });

    it('groups footer links as Candidates, Employers, IT-Hunt', () => {
        const groups = footerGroups(identity);
        expect(groups.map((group) => group.title)).toEqual(['Candidates', 'Employers', 'IT-Hunt']);
        expect(groups.every((group) => group.links.length > 0)).toBe(true);
    });

    it('keeps the brand name untranslated', () => {
        expect(footerGroups(() => 'X')[2].title).toBe('IT-Hunt');
    });

    it('points every link at a path on this site', () => {
        const links = [...headerNav(identity), ...footerGroups(identity).flatMap((group) => group.links)];
        expect(links.every((link) => link.href.startsWith('/'))).toBe(true);
    });

    it('shows language and currency on the settings chip, defaulting to English and EUR', () => {
        expect(settingsChipText({ language: 'ro', currency: 'USD' })).toBe('RO · $ USD');
        expect(settingsChipText(undefined)).toBe('EN · € EUR');
    });

    it('keeps the footer link labels and groups of the board (SiteFooter)', () => {
        const groups = footerGroups(identity);
        expect(groups.map((group) => group.links.map((link) => link.label))).toEqual([
            ['Find IT jobs', 'Your profile', 'My applications'],
            ['Post a vacancy', 'AI pipeline', 'Response templates'],
            ['About', 'Privacy', 'Become a sponsor'],
        ]);
    });

    it('words the footer tagline and legal line as on the board', () => {
        expect(footerTagline(identity)).toBe('The IT job platform built for Moldova. AI-matched, fast, and free for candidates.');
        const t = (key: string, replacements?: Record<string, string | number>) => key.replace(':year', String(replacements?.year));
        expect(footerLegal('2026', t)).toBe('© 2026 IT-Hunt. Made in Chișinău.');
    });

    it('builds the avatar initials from the user name', () => {
        expect(userInitials('Ana Rusu')).toBe('AR');
        expect(userInitials('  ana  ')).toBe('A');
        expect(userInitials('Ana Maria Rusu')).toBe('AR');
        expect(userInitials('')).toBe('');
        expect(userInitials(undefined)).toBe('');
    });
});

describe('shell sidebar and popup helpers (spec 008 phase 2)', () => {
    const identity = (key: string) => key;

    describe('sidebarGroups', () => {
        const titles = (role: string | undefined) =>
            sidebarGroups(role, identity).map((group) => [group.label, group.items.map((item) => item.title)]);

        it('gives a candidate one "Job search" group, Dashboard first', () => {
            expect(titles('candidate')).toEqual([['Job search', ['Dashboard', 'Browse jobs', 'My profile', 'My applications']]]);
        });

        it('gives an employer one "Hiring" group, Dashboard first', () => {
            expect(titles('employer')).toEqual([['Hiring', ['Dashboard', 'Vacancies', 'Company', 'Response templates']]]);
        });

        it('gives an admin the employer items first, then the candidate items, with a single Dashboard', () => {
            const groups = sidebarGroups('admin', identity);
            expect(groups.map((group) => group.label)).toEqual(['Hiring', 'Job search']);
            const all = groups.flatMap((group) => group.items.map((item) => item.title));
            expect(all.filter((title) => title === 'Dashboard')).toHaveLength(1);
            expect(all[0]).toBe('Dashboard');
        });

        it('treats a missing role as candidate and any other role as employer (as before the redesign)', () => {
            expect(titles(undefined)).toEqual(titles('candidate'));
            expect(titles('recruiter')).toEqual(titles('employer'));
        });

        it('translates every label and title through t()', () => {
            const groups = sidebarGroups('admin', () => 'X');
            expect(groups.every((group) => group.label === 'X' && group.items.every((item) => item.title === 'X'))).toBe(true);
        });

        it('points every item at a path on this site, unique within the sidebar', () => {
            for (const role of ['candidate', 'employer', 'admin']) {
                const hrefs = sidebarGroups(role, identity).flatMap((group) => group.items.map((item) => item.href));
                expect(hrefs.every((href) => href.startsWith('/'))).toBe(true);
                expect(new Set(hrefs).size).toBe(hrefs.length);
            }
        });
    });

    describe('isNavActive', () => {
        it('matches the exact path', () => {
            expect(isNavActive('/jobs', '/jobs')).toBe(true);
        });

        it('ignores the query string and hash of the current url', () => {
            expect(isNavActive('/jobs', '/jobs?page=2')).toBe(true);
            expect(isNavActive('/jobs', '/jobs#top')).toBe(true);
        });

        it('matches nested paths under the item', () => {
            expect(isNavActive('/employer/vacancies', '/employer/vacancies/12/edit')).toBe(true);
        });

        it('does not match a sibling that only shares a prefix', () => {
            expect(isNavActive('/jobs', '/jobsite')).toBe(false);
            expect(isNavActive('/employer/company', '/employer/vacancies')).toBe(false);
        });
    });

    describe('profileStrengthPercent', () => {
        it('rounds and clamps to 0–100', () => {
            expect(profileStrengthPercent(72.4)).toBe(72);
            expect(profileStrengthPercent(140)).toBe(100);
            expect(profileStrengthPercent(-3)).toBe(0);
            expect(profileStrengthPercent(0)).toBe(0);
        });

        it('returns null when there is no usable value, so the card is not rendered', () => {
            expect(profileStrengthPercent(undefined)).toBeNull();
            expect(profileStrengthPercent(null)).toBeNull();
            expect(profileStrengthPercent(Number.NaN)).toBeNull();
            expect(profileStrengthPercent('80')).toBeNull();
        });
    });

    describe('settingsRows', () => {
        it('lists the three languages by their own names with a code chip and marks the active one (SettingsPopup board)', () => {
            const rows = settingsRows('language', { language: 'ro', currency: 'EUR' }, identity);
            expect(rows.map((row) => [row.code, row.chip, row.label, row.checked])).toEqual([
                ['en', 'EN', 'English', false],
                ['ro', 'RO', 'Română', true],
                ['ru', 'RU', 'Русский', false],
            ]);
        });

        it('lists the three currencies with a symbol chip and "(symbol) name" labels, marking the active one', () => {
            const rows = settingsRows('currency', { language: 'en', currency: 'USD' }, identity);
            expect(rows.map((row) => [row.code, row.chip, row.label, row.checked])).toEqual([
                ['EUR', '€', '(€) Euro', false],
                ['USD', '$', '($) US Dollar', true],
                ['MDL', 'L', '(L) Moldovan Leu', false],
            ]);
        });

        it('falls back to English and EUR as active when the settings are missing', () => {
            expect(settingsRows('language', undefined, identity).find((row) => row.checked)?.code).toBe('en');
            expect(settingsRows('currency', undefined, identity).find((row) => row.checked)?.code).toBe('EUR');
        });

        it('translates the currency names through t() and leaves language names in their own language', () => {
            expect(settingsRows('currency', undefined, () => 'X').every((row) => row.label.endsWith(' X'))).toBe(true);
            expect(settingsRows('language', undefined, () => 'X').map((row) => row.label)).toEqual(['English', 'Română', 'Русский']);
        });
    });

    describe('settingsHint', () => {
        it('words the line under each tab as on the SettingsPopup board', () => {
            expect(settingsHint('language', identity)).toBe('Interface and job titles switch instantly. Saved for next time.');
            expect(settingsHint('currency', identity)).toBe('Salaries convert live at today’s rate. Saved for next time.');
        });
    });

    describe('sidebar user block (AppSidebar board)', () => {
        it('labels the role under the name: Candidate, HR for employers, Admin', () => {
            expect(sidebarRoleLabel('candidate', identity)).toBe('Candidate');
            expect(sidebarRoleLabel(undefined, identity)).toBe('Candidate');
            expect(sidebarRoleLabel('employer', identity)).toBe('HR');
            expect(sidebarRoleLabel('admin', identity)).toBe('Admin');
        });

        it('uses the blue avatar for candidates and the warm one for everyone else', () => {
            expect(sidebarAvatarTone('candidate')).toBe('candidate');
            expect(sidebarAvatarTone(undefined)).toBe('candidate');
            expect(sidebarAvatarTone('employer')).toBe('employer');
            expect(sidebarAvatarTone('admin')).toBe('employer');
        });
    });
});

describe('home content (spec 010 phase 1)', () => {
    const identity = (key: string) => key;

    it('lists the five "Try" terms from the page card, in order', () => {
        expect(HOME_TRY_TERMS).toEqual(['React', 'DevOps', 'QA', 'Data', 'Mobile']);
    });

    it('lists the ten role chips from the page card, in order', () => {
        expect(HOME_ROLES).toEqual([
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
        ]);
    });

    it('builds /jobs?q= links with the term URL-encoded', () => {
        expect(homeSearchHref('React')).toBe('/jobs?q=React');
        expect(homeSearchHref('Data & ML')).toBe('/jobs?q=Data%20%26%20ML');
        expect(homeSearchHref('UI/UX Design')).toBe('/jobs?q=UI%2FUX%20Design');
    });

    it('describes three numbered matching steps, each with a title and a body', () => {
        const steps = matchingSteps(identity);
        expect(steps).toHaveLength(3);
        expect(steps.map((step) => step.number)).toEqual(['01', '02', '03']);
        expect(steps.every((step) => step.title !== '' && step.body !== '')).toBe(true);
    });

    it('translates step text through t()', () => {
        expect(matchingSteps(() => 'X').every((step) => step.title === 'X' && step.body === 'X')).toBe(true);
    });

    it('builds a sample pipeline with scores within 0–100 and no empty fields', () => {
        const rows = samplePipeline(identity);
        expect(rows.length).toBeGreaterThanOrEqual(3);
        expect(rows.every((row) => row.score >= 0 && row.score <= 100)).toBe(true);
        expect(rows.every((row) => row.name !== '' && row.skills !== '')).toBe(true);
    });
});

describe('home content matches the Main board (spec 024 phase 3)', () => {
    const identity = (key: string) => key;

    it('words the hero, the section eyebrows and headings as the board does', () => {
        const copy = homeCopy(identity);
        expect(copy.eyebrow).toBe('AI matching · Free for candidates');
        expect(copy.lead).toBe('IT-Hunt reads your skills, stack and languages, then ranks every IT vacancy in Moldova by how well it fits you.');
        expect(copy.region).toBe('All Moldova');
        expect(copy.searchJobs).toBe('Search jobs');
        expect(copy.feedEyebrow).toBe('01 — Your feed');
        expect(copy.feedTitle).toBe('Every vacancy, ranked for you.');
        expect(copy.howEyebrow).toBe('02 — How matching works');
        expect(copy.howTitle).toBe('Three steps. One of them is optional.');
        expect(copy.employersEyebrow).toBe('03 — For employers');
        expect(copy.employersTitle).toBe('Hire with the shortlist already sorted.');
        expect(copy.browseTitle).toBe('Browse by role');
        expect(copy.supportTitle).toBe('Support us');
        expect(copy.supportBody).toBe('IT-Hunt stays free for candidates. Sponsors keep it that way.');
        expect(copy.sponsor).toBe('Become a sponsor / hero');
    });

    it('capitalises the first word of the hero headline as the board does (spec 027)', () => {
        expect(heroHeadline(identity)).toEqual({ lead: 'Finding the', accent: 'right company', tail: 'is easier than ever.' });
        const translated = (key: string) => (key === 'finding the' ? 'găsirea' : key);
        expect(heroHeadline(translated).lead).toBe('Găsirea');
    });

    it('turns "senior react remote" into three tokens for the plain-language demo', () => {
        expect(parseDemo(identity)).toEqual({
            lead: 'Plain language works.',
            example: '“senior react remote” becomes',
            tokens: ['Senior', 'React', 'Remote'],
        });
    });

    it('describes the three steps with the board copy and a mini mockup each', () => {
        const steps = matchingSteps(identity);
        expect(steps.map((step) => step.title)).toEqual(['Tell us what you do', 'See why a job fits', 'Apply in one step']);
        expect(steps[0].body).toBe('Skills, stack, languages and seniority. Two minutes, and every search gets smarter.');
        expect(steps[1].body).toBe('Each score breaks down into skills, stack, languages and seniority, so you know what to brush up on.');
        expect(steps[2].body).toBe('No account needed — just your email and resume. Create a profile later if you want the match.');
        expect(steps[0].mockup).toEqual({
            kind: 'skills',
            chips: [
                { label: 'React', accent: true },
                { label: 'TypeScript', accent: true },
                { label: 'Node.js', accent: true },
                { label: 'English', accent: false },
                { label: 'Romanian', accent: false },
            ],
            add: '+ add skill',
        });
        expect(steps[1].mockup).toEqual({
            kind: 'factors',
            rows: [
                { label: 'Skills', value: 90, good: true },
                { label: 'Stack', value: 85, good: true },
                { label: 'Languages', value: 100, good: true },
                { label: 'Seniority', value: 70, good: false },
            ],
        });
        expect(steps[2].mockup).toEqual({ kind: 'apply', email: 'you@example.com', file: 'resume.pdf', action: 'Apply' });
    });

    it('lists the three employer bullets and the sample pipeline of the board', () => {
        expect(employerBullets(identity)).toEqual([
            'AI-ranked pipeline with notes for your team',
            'One-click invites, requests and declines',
            'Verified company badge candidates can trust',
        ]);
        const rows = samplePipeline(identity);
        expect(rows.map((row) => [row.name, row.skills, row.score, row.guest])).toEqual([
            ['Mihai Ciobanu', 'React · TypeScript · 6 yrs', 96, false],
            ['Elena Popescu', 'Vue · TypeScript · 5 yrs', 84, false],
            ['Andrei Guțu', 'Angular · JavaScript · 3 yrs', 58, true],
        ]);
        expect(rows.map((row) => row.category)).toEqual(['excellent', 'strong', 'potential']);
    });

    it('picks the avatar tone by position and wraps around', () => {
        expect(avatarTone(0)).not.toEqual(avatarTone(1));
        expect(avatarTone(0)).toEqual(avatarTone(4));
        expect(avatarTone(-1)).toEqual(avatarTone(3));
    });
});

describe('normalizeSort (spec 011, T003)', () => {
    it('keeps the three known values and falls back to relevance', () => {
        expect(normalizeSort('newest')).toBe('newest');
        expect(normalizeSort('salary')).toBe('salary');
        expect(normalizeSort('relevance')).toBe('relevance');
        expect(normalizeSort('bogus')).toBe('relevance');
        expect(normalizeSort(undefined)).toBe('relevance');
        expect(normalizeSort(null)).toBe('relevance');
    });
});

describe('parseSalaryFrom (spec 011, T002)', () => {
    it('turns the applied query value into a number or an empty field', () => {
        expect(parseSalaryFrom('3000')).toBe(3000);
        expect(parseSalaryFrom(2500)).toBe(2500);
        expect(parseSalaryFrom('')).toBe('');
        expect(parseSalaryFrom(null)).toBe('');
        expect(parseSalaryFrom('abc')).toBe('');
        expect(parseSalaryFrom('0')).toBe('');
        expect(parseSalaryFrom('-5')).toBe('');
    });
});

describe('buildSearchParams (spec 011, T002/T003)', () => {
    it('drops empty values and the default sort', () => {
        expect(buildSearchParams({ q: '', seniority: '', work_type: '', employment_type: '', salary_min: '', sort: 'relevance' })).toEqual({});
    });

    it('sends every filter that is set, with the sort when it is not relevance', () => {
        expect(
            buildSearchParams({
                q: 'react',
                seniority: 'senior',
                work_type: 'remote',
                employment_type: 'full',
                salary_min: 3000,
                sort: 'salary',
            }),
        ).toEqual({ q: 'react', seniority: 'senior', work_type: 'remote', employment_type: 'full', salary_min: 3000, sort: 'salary' });
    });

    it('changing only the sort keeps the other params', () => {
        const base = {
            q: 'php',
            seniority: 'mid',
            work_type: '',
            employment_type: 'contract',
            salary_min: 1000 as number | '',
            sort: 'relevance' as const,
        };
        expect(buildSearchParams({ ...base, sort: 'newest' })).toEqual({
            q: 'php',
            seniority: 'mid',
            employment_type: 'contract',
            salary_min: 1000,
            sort: 'newest',
        });
    });
});

describe('isSlashShortcut (spec 011, T002)', () => {
    const ev = (key: string, target: { tagName: string; isContentEditable?: boolean }, extra: Partial<KeyboardEvent> = {}) =>
        ({ key, target, ctrlKey: false, metaKey: false, altKey: false, ...extra }) as unknown as KeyboardEvent;

    it('fires for a bare "/" on non-editable content', () => {
        expect(isSlashShortcut(ev('/', { tagName: 'MAIN' }))).toBe(true);
        expect(isSlashShortcut(ev('/', { tagName: 'BUTTON' }))).toBe(true);
    });

    it('ignores other keys, modifiers and typing in a field', () => {
        expect(isSlashShortcut(ev('a', { tagName: 'MAIN' }))).toBe(false);
        expect(isSlashShortcut(ev('/', { tagName: 'MAIN' }, { ctrlKey: true }))).toBe(false);
        expect(isSlashShortcut(ev('/', { tagName: 'INPUT' }))).toBe(false);
        expect(isSlashShortcut(ev('/', { tagName: 'TEXTAREA' }))).toBe(false);
        expect(isSlashShortcut(ev('/', { tagName: 'DIV', isContentEditable: true }))).toBe(false);
    });
});

describe('result card helpers (spec 011, T004-T006)', () => {
    it('companyInitials takes up to two leading letters, uppercase', () => {
        expect(companyInitials('Acme Corp')).toBe('AC');
        expect(companyInitials('  endava ')).toBe('E');
        expect(companyInitials('one two three')).toBe('OT');
        expect(companyInitials(null)).toBe('?');
        expect(companyInitials('')).toBe('?');
    });

    it('resultTags merges skills and stack, drops case-insensitive duplicates, formats and limits', () => {
        expect(resultTags(['react', 'node_js'], ['React', 'docker'], 6)).toEqual(['React', 'Node js', 'Docker']);
        expect(resultTags(['a', 'b', 'c', 'd'], [], 2)).toEqual(['A', 'B']);
        expect(resultTags([], [], 6)).toEqual([]);
        expect(resultTags(undefined, ['go'], 6)).toEqual(['Go']);
    });

    it('pageParams keeps the applied filters, drops empties and the default sort, adds page past the first', () => {
        const applied = { q: 'react', seniority: null, work_type: '', technologies: [], salary_min: 3000, sort: 'relevance', page: 4 };
        expect(pageParams(applied, 1)).toEqual({ q: 'react', salary_min: 3000 });
        expect(pageParams({ ...applied, sort: 'newest' }, 3)).toEqual({ q: 'react', salary_min: 3000, sort: 'newest', page: 3 });
    });

    it('pageCount rounds up and is at least one', () => {
        expect(pageCount(0, 20)).toBe(1);
        expect(pageCount(20, 20)).toBe(1);
        expect(pageCount(21, 20)).toBe(2);
        expect(pageCount(100, 0)).toBe(1);
    });
});

describe('skillMarks (spec 012, T002)', () => {
    it('marks each required skill as have or lack from match.matched and match.missing, case-insensitively', () => {
        const marks = skillMarks(['React', 'node_js', 'Docker'], { matched: ['react', 'Docker'], missing: ['Node_js'] });
        expect(marks).toEqual([
            { label: 'React', state: 'have' },
            { label: 'Node js', state: 'lack' },
            { label: 'Docker', state: 'have' },
        ]);
    });

    it('leaves every skill unmarked without a match (guest, employer, no profile)', () => {
        expect(skillMarks(['php', 'go'], null)).toEqual([
            { label: 'Php', state: 'unknown' },
            { label: 'Go', state: 'unknown' },
        ]);
        expect(skillMarks(['php'], undefined)).toEqual([{ label: 'Php', state: 'unknown' }]);
    });

    it('leaves a skill unmarked when the matcher listed it in neither list', () => {
        expect(skillMarks(['php'], { matched: [], missing: [] })).toEqual([{ label: 'Php', state: 'unknown' }]);
    });

    it('counts a skill in both lists as have, drops blanks and duplicates, keeps order', () => {
        const marks = skillMarks([' php ', 'PHP', '', 'go'], { matched: ['php'], missing: ['php', 'go'] });
        expect(marks).toEqual([
            { label: 'Php', state: 'have' },
            { label: 'Go', state: 'lack' },
        ]);
    });

    it('copes with missing arrays', () => {
        expect(skillMarks(undefined, null)).toEqual([]);
        expect(skillMarks(['go'], { matched: undefined, missing: undefined } as never)).toEqual([{ label: 'Go', state: 'unknown' }]);
    });
});

describe('headerTags (spec 012, T001)', () => {
    const roTags: Translations = { Senior: 'Senior ro', Remote: 'La distanță' };
    const tt = (key: string) => translate(roTags, key);
    const identity = (key: string) => key;

    it('lists seniority, work type and employment type as interface text, then the stack capitalised', () => {
        const tags = headerTags({ seniority: 'senior', work_type: 'remote', employment_type: 'full', technologies: ['laravel', 'vue'] }, tt);
        expect(tags).toEqual(['Senior ro', 'La distanță', 'Full', 'Laravel', 'Vue']);
    });

    it('skips empty fields and does not repeat a technology (any case)', () => {
        const tags = headerTags({ seniority: null, work_type: '', employment_type: undefined, technologies: ['PHP', 'php', ' '] }, identity);
        expect(tags).toEqual(['PHP']);
        expect(headerTags({}, identity)).toEqual([]);
    });
});

describe('boardTags (024 fidelity, Vacancy board)', () => {
    const identity = (key: string) => key;

    it('puts the three board tags first, with the employment type worded as the board does', () => {
        const tags = boardTags(
            { seniority: 'senior', work_type: 'remote', employment_type: 'full', technologies: ['laravel', 'Laravel', 'vue'] },
            identity,
        );
        expect(tags.primary).toEqual(['Senior', 'Remote', 'Full-time']);
        expect(tags.stack).toEqual(['Laravel', 'Vue']);
    });

    it('skips what the vacancy does not have', () => {
        const tags = boardTags({ seniority: null, work_type: 'hybrid', employment_type: 'part', technologies: [' '] }, identity);
        expect(tags.primary).toEqual(['Hybrid', 'Part-time']);
        expect(tags.stack).toEqual([]);
        expect(boardTags({}, identity)).toEqual({ primary: [], stack: [] });
    });
});

describe('factorNotes (spec 012, T003)', () => {
    const vacancy = { required_skills: ['react', 'graphql'], technologies: ['laravel'], languages: ['English', 'Romanian'], seniority: 'senior' };
    const identity = (key: string, r?: Record<string, string | number>) => key.replace(/:(\w+)/g, (_, k) => String(r?.[k] ?? `:${k}`));

    it('names the lacking skills, stack items and languages from match.missing', () => {
        const notes = factorNotes(
            vacancy,
            {
                factors: { skills: 0.5, stack: 0, languages: 0.5, seniority: 1 },
                matched: ['react', 'English'],
                missing: ['GraphQL', 'Laravel', 'Romanian'],
            },
            identity,
        );
        expect(notes.skills).toBe('Not on your profile: Graphql');
        expect(notes.stack).toBe('Not on your profile: Laravel');
        expect(notes.languages).toBe('Not on your profile: Romanian');
    });

    it('says everything is covered when nothing is missing and something matched', () => {
        const notes = factorNotes(
            vacancy,
            {
                factors: { skills: 1, stack: 1, languages: 1, seniority: 1 },
                matched: ['React', 'GraphQL', 'laravel', 'english', 'romanian'],
                missing: [],
            },
            identity,
        );
        expect(notes.skills).toBe('All on your profile');
        expect(notes.stack).toBe('All on your profile');
        expect(notes.languages).toBe('All on your profile');
    });

    it('gives no note for a list the vacancy leaves empty or the matcher did not classify', () => {
        const notes = factorNotes(
            { required_skills: [], technologies: ['go'], languages: [], seniority: null },
            { factors: { skills: 1, stack: 0.5, languages: 1, seniority: 0.5 }, matched: [], missing: [] },
            identity,
        );
        expect(notes).toEqual({});
    });

    it('describes the level the role asks for, and only for factors that are present', () => {
        const fits = factorNotes(vacancy, { factors: { seniority: 1 }, matched: [], missing: [] }, identity);
        expect(fits).toEqual({ seniority: 'The role asks for the Senior level' });
        const off = factorNotes(vacancy, { factors: { seniority: 0.4 }, matched: [], missing: [] }, identity);
        expect(off).toEqual({ seniority: 'The role asks for the Senior level' });
        expect(factorNotes(vacancy, null, identity)).toEqual({});
    });
});

describe('applyPanelState (spec 012, T003-T005)', () => {
    const base = { status: 'published', alreadyApplied: false, canApply: true, isCandidate: true, isGuest: false };

    it('picks one state, closed first, then applied', () => {
        expect(applyPanelState({ ...base, status: 'closed', canApply: false })).toBe('closed');
        expect(applyPanelState({ ...base, status: 'closed', alreadyApplied: true, canApply: false })).toBe('closed');
        expect(applyPanelState({ ...base, alreadyApplied: true, canApply: false })).toBe('applied');
    });

    it('separates employer, guest and candidate', () => {
        expect(applyPanelState({ ...base, isCandidate: false })).toBe('employer');
        expect(applyPanelState({ ...base, isGuest: true })).toBe('guest');
        expect(applyPanelState(base)).toBe('candidate');
    });

    it('shows nothing when applying is not possible for another reason', () => {
        expect(applyPanelState({ ...base, canApply: false })).toBe('none');
    });
});

describe('dashboard helpers (spec 015)', () => {
    const empty = { applied: 0, screening: 0, interview: 0, offer: 0, hired: 0, rejected: 0 };

    it('firstName takes the first word and is empty for a blank name', () => {
        expect(firstName('Ana Popescu')).toBe('Ana');
        expect(firstName('  Ion   Rusu ')).toBe('Ion');
        expect(firstName('')).toBe('');
        expect(firstName(null)).toBe('');
        expect(firstName(undefined)).toBe('');
    });

    it('counts only the stages still in progress as active, and totals every stage', () => {
        expect(activeApplications({ ...empty, applied: 2, screening: 1, interview: 1, offer: 1, hired: 4, rejected: 3 })).toBe(5);
        expect(activeApplications(empty)).toBe(0);
        expect(totalApplications({ ...empty, applied: 2, hired: 1, rejected: 3 })).toBe(6);
    });

    it('stageSegments is empty with no applications', () => {
        expect(stageSegments(empty)).toEqual([]);
    });

    it('stageSegments lists non-empty stages in pipeline order with their share of the total', () => {
        const segments = stageSegments({ ...empty, applied: 2, interview: 1, rejected: 1 });

        expect(segments.map((s) => s.stage)).toEqual(['applied', 'interview', 'rejected']);
        expect(segments.map((s) => s.count)).toEqual([2, 1, 1]);
        expect(segments.map((s) => s.percent)).toEqual([50, 25, 25]);
        expect(stageSegments({ applied: 1 }).map((s) => s.stage)).toEqual(['applied']);
    });

    it('relativeTime uses the largest whole unit in the active language', () => {
        const now = new Date('2026-11-26T12:00:00Z');

        expect(relativeTime('2026-11-26T09:00:00Z', now, 'en')).toBe('3 hours ago');
        expect(relativeTime('2026-11-24T12:00:00Z', now, 'en')).toBe('2 days ago');
        expect(relativeTime('2026-11-26T11:59:30Z', now, 'en')).toBe('now');
        expect(relativeTime('not a date', now, 'en')).toBe('');
    });
});

describe('dashboard board copy (spec 024 phase 8)', () => {
    const echo = (key: string, replacements?: Record<string, string | number>) =>
        Object.entries(replacements ?? {}).reduce((text, [name, value]) => text.replace(`:${name}`, String(value)), key);

    it('greets by the hour: morning until noon, afternoon until six, evening after', () => {
        expect(dashboardGreeting(5, 'Ana', echo)).toBe('Good morning, Ana');
        expect(dashboardGreeting(11, 'Ana', echo)).toBe('Good morning, Ana');
        expect(dashboardGreeting(12, 'Ana', echo)).toBe('Good afternoon, Ana');
        expect(dashboardGreeting(17, 'Ana', echo)).toBe('Good afternoon, Ana');
        expect(dashboardGreeting(18, 'Ana', echo)).toBe('Good evening, Ana');
        expect(dashboardGreeting(2, 'Ana', echo)).toBe('Good evening, Ana');
    });

    it('draws an invite as the green chip, a rejection as the red one and anything else as the blue one', () => {
        expect(updateChip('application.invite', echo)).toEqual({ label: 'Invite to interview', tone: 'success' });
        expect(updateChip('application.reject', echo)).toEqual({ label: 'Rejected', tone: 'destructive' });
        expect(updateChip('stage_changed', echo)).toEqual({ label: 'Message', tone: 'info' });
        expect(updateChip(null, echo)).toEqual({ label: 'Message', tone: 'info' });
    });

    it('shows the bell dot only when an employer message is available, and states the count in the label', () => {
        expect(notificationsBell(0, echo)).toEqual({ showDot: false, label: 'Notifications: 0' });
        expect(notificationsBell(-1, echo)).toEqual({ showDot: false, label: 'Notifications: 0' });
        expect(notificationsBell(1, echo)).toEqual({ showDot: true, label: 'Notifications: 1' });
        expect(notificationsBell(2, echo)).toEqual({ showDot: true, label: 'Notifications: 2' });
    });
});

describe('my applications (spec 017 phase 1)', () => {
    it('distinguishes a genuinely empty list from an empty filter', () => {
        expect(applicationEmptyLabel(0, 'active', t)).toBe('No applications yet.');
        expect(applicationEmptyLabel(1, 'active', t)).toBe('No active applications.');
        expect(applicationEmptyLabel(1, 'closed', t)).toBe('No closed applications.');
    });
    const row = (stage: string, status: string | null = 'published') => ({ stage, vacancy: { status } });

    it('takes up to two initials from a company name', () => {
        expect(initials('Acme')).toBe('A');
        expect(initials('Acme Corp')).toBe('AC');
        expect(initials('  big  blue  machines ')).toBe('BB');
        expect(initials('ünder Löwe')).toBe('ÜL');
    });

    it('gives no initials for a missing or blank name', () => {
        expect(initials(null)).toBe('');
        expect(initials(undefined)).toBe('');
        expect(initials('   ')).toBe('');
    });

    it('treats rejected, hired and closed-vacancy applications as closed', () => {
        expect(isClosedApplication(row('rejected'))).toBe(true);
        expect(isClosedApplication(row('hired'))).toBe(true);
        expect(isClosedApplication(row('interview', 'closed'))).toBe(true);
        expect(isClosedApplication(row('applied'))).toBe(false);
        expect(isClosedApplication(row('offer', null))).toBe(false);
    });

    it('filters into Active and Closed without losing or duplicating rows', () => {
        const rows = [row('applied'), row('rejected'), row('screening', 'closed'), row('hired'), row('offer')];

        expect(filterApplications(rows, 'active')).toEqual([rows[0], rows[4]]);
        expect(filterApplications(rows, 'closed')).toEqual([rows[1], rows[2], rows[3]]);
    });

    it('counts both tabs', () => {
        expect(applicationTabCounts([row('applied'), row('rejected'), row('hired'), row('interview')])).toEqual({ active: 2, closed: 2 });
        expect(applicationTabCounts([])).toEqual({ active: 0, closed: 0 });
    });
});

describe('employer messages (spec 017 phase 2)', () => {
    it('identifies status advances and requests without confusing them with messages', () => {
        expect(applicationNotificationLabel('application.advance', 'screening', t)).toBe('Preselecție');
        expect(applicationNotificationLabel('application.advance', 'interview', t)).toBe('Interview');
        expect(applicationNotificationLabel('application.advance', 'offer', t)).toBe('Offer');
        expect(applicationNotificationLabel('application.advance', 'hired', t)).toBe('Hired');
        expect(applicationNotificationLabel('application.advance', null, t)).toBe('Application updated');
        expect(applicationNotificationLabel('application.request_info', 'screening', t)).toBe('Information requested');
        expect(applicationNotificationLabel('application.invite', 'interview', t)).toBe('Interview invitation');
        expect(applicationNotificationLabel('application.reject', 'rejected', t)).toBe('Rejected');
    });
    // Reuses existing catalogue keys only: the shared translation budget (NFR-400) has no room for new ones.
    const ro2 = (key: string) => translate({ Interview: 'Interviu', Rejected: 'Respins', Message: 'Mesaj' }, key);

    it('labels invitations and decisions, in the active language', () => {
        expect(messageTypeLabel('application.invite', ro2)).toBe('Interviu');
        expect(messageTypeLabel('application.reject', ro2)).toBe('Respins');
    });

    it('labels every other employer action as a Message', () => {
        expect(messageTypeLabel('application.request_info', ro2)).toBe('Mesaj');
        expect(messageTypeLabel('application.advance', ro2)).toBe('Mesaj');
    });

    it('falls back to a generic Message chip for an unknown or missing type', () => {
        expect(messageTypeLabel('application.something_new', t)).toBe('Message');
        expect(messageTypeLabel('', t)).toBe('Message');
        expect(messageTypeLabel(null, t)).toBe('Message');
    });
});

describe('settingsTabs', () => {
    const id = (key: string) => key;

    it('lists Profile, Password and Language & currency in that order', () => {
        expect(settingsTabs(id).map((tab) => tab.title)).toEqual(['Profile', 'Password', 'Language & currency']);
    });

    it('links the first two tabs to the existing routes and the third to the language card', () => {
        expect(settingsTabs(id).map((tab) => tab.href)).toEqual(['/settings/profile', '/settings/password', '/settings/profile#language']);
    });
});

describe('settingsCopy', () => {
    const id = (key: string) => key;

    it('words the section help texts and the delete card as on the Account board', () => {
        const copy = settingsCopy(id);
        expect(copy.passwordHelp).toBe('Use a long, random password to stay secure');
        expect(copy.languageHelp).toBe('Applies everywhere, including salaries');
        expect(copy.deleteHelp).toBe('Deletes your profile, resume and application history. This can’t be undone.');
    });

    it('passes every line through the translator', () => {
        const copy = settingsCopy((key) => `<${key}>`);
        expect(Object.values(copy).every((line) => line.startsWith('<') && line.endsWith('>'))).toBe(true);
    });
});

describe('activeSettingsTab', () => {
    it('follows the route', () => {
        expect(activeSettingsTab('/settings/profile', '')).toBe('profile');
        expect(activeSettingsTab('/settings/password', '')).toBe('password');
    });

    it('marks Language & currency when the language card is targeted', () => {
        expect(activeSettingsTab('/settings/profile', '#language')).toBe('language');
    });

    it('ignores an unrelated hash and a trailing slash', () => {
        expect(activeSettingsTab('/settings/profile/', '#other')).toBe('profile');
    });

    it('returns null outside the settings pages', () => {
        expect(activeSettingsTab('/dashboard', '')).toBeNull();
    });
});

describe('buildVacancyPayload (spec 020 phase 1)', () => {
    const vacancyFormBase: VacancyFormValues = {
        title: 'Senior Frontend Engineer',
        description: 'Build things.',
        required_skills: ['React', 'TypeScript'],
        technologies: ['Next.js'],
        seniority: 'senior',
        languages: ['English', 'Romanian'],
        salary_min: 3000,
        salary_max: 4500,
        currency: 'EUR',
        salary_period: '',
        salary_basis: '',
        work_type: 'remote',
        office_days: '',
        work_from_moldova: '',
        team_languages: [],
        interview_languages: [],
        hiring_stages: [],
        employment_type: 'full',
        location: 'Chișinău',
    };

    it('submits the chip arrays unchanged under the existing field names', () => {
        const payload = buildVacancyPayload(vacancyFormBase);

        expect(payload.required_skills).toEqual(['React', 'TypeScript']);
        expect(payload.technologies).toEqual(['Next.js']);
        expect(payload.languages).toEqual(['English', 'Romanian']);
    });

    it('turns empty optional values into null and keeps the salary in its original currency', () => {
        const payload = buildVacancyPayload({
            ...vacancyFormBase,
            seniority: '',
            salary_min: '',
            salary_max: '',
            currency: 'MDL',
            work_type: '',
            employment_type: '',
            location: '',
        });

        expect(payload).toMatchObject({
            seniority: null,
            salary_min: null,
            salary_max: null,
            currency: 'MDL',
            work_type: null,
            employment_type: null,
            location: null,
        });
    });

    it('keeps title and description verbatim and coerces salary to numbers', () => {
        const payload = buildVacancyPayload({ ...vacancyFormBase, salary_min: '2500' as unknown as number });

        expect(payload.title).toBe('Senior Frontend Engineer');
        expect(payload.description).toBe('Build things.');
        expect(payload.salary_min).toBe(2500);
    });

    it('does not leak form-only keys', () => {
        expect(Object.keys(buildVacancyPayload(vacancyFormBase)).sort()).toEqual(
            [
                'currency',
                'description',
                'employment_type',
                'hiring_stages',
                'interview_languages',
                'languages',
                'location',
                'office_days',
                'required_skills',
                'salary_basis',
                'salary_max',
                'salary_min',
                'salary_period',
                'seniority',
                'team_languages',
                'technologies',
                'title',
                'work_from_moldova',
                'work_type',
            ].sort(),
        );
    });

    it('sends every unset pilot term as null or an empty list, so the server keeps it unknown (spec 028 AC-3)', () => {
        expect(buildVacancyPayload(vacancyFormBase)).toMatchObject({
            salary_period: null,
            salary_basis: null,
            office_days: null,
            work_from_moldova: null,
            team_languages: [],
            interview_languages: [],
            hiring_stages: [],
        });
    });

    it('keeps zero office days and "no" as known values and maps yes and no to booleans', () => {
        const known = {
            ...vacancyFormBase,
            salary_period: 'month',
            salary_basis: 'net',
            office_days: 0,
            work_from_moldova: 'no',
            team_languages: ['English'],
            interview_languages: ['Romanian'],
            hiring_stages: ['Intro call', 'Offer'],
        };

        expect(buildVacancyPayload(known)).toMatchObject({
            salary_period: 'month',
            salary_basis: 'net',
            office_days: 0,
            work_from_moldova: false,
            team_languages: ['English'],
            interview_languages: ['Romanian'],
            hiring_stages: ['Intro call', 'Offer'],
        });
        expect(buildVacancyPayload({ ...known, work_from_moldova: 'yes', office_days: '3' as unknown as number })).toMatchObject({
            work_from_moldova: true,
            office_days: 3,
        });
    });
});

const previewEmpty: VacancyFormValues = {
    title: '',
    description: '',
    required_skills: [],
    technologies: [],
    seniority: '',
    languages: [],
    salary_min: '',
    salary_max: '',
    currency: 'EUR',
    salary_period: '',
    salary_basis: '',
    work_type: '',
    office_days: '',
    work_from_moldova: '',
    team_languages: [],
    interview_languages: [],
    hiring_stages: [],
    employment_type: '',
    location: '',
};

const previewPassed = (form: VacancyFormValues) => Object.fromEntries(matchingChecks(form).map((c) => [c.id, c.passed]));

describe('matchingChecks (spec 020 phase 2)', () => {
    it('lists the three rules in a fixed order', () => {
        expect(matchingChecks(previewEmpty).map((c) => c.id)).toEqual(['salary', 'languages', 'skills']);
    });

    it('fails every rule on an empty form', () => {
        expect(previewPassed(previewEmpty)).toEqual({ salary: false, languages: false, skills: false });
    });

    it('passes the salary rule when both bounds are set and ordered', () => {
        expect(previewPassed({ ...previewEmpty, salary_min: 2000, salary_max: 3000 }).salary).toBe(true);
        expect(previewPassed({ ...previewEmpty, salary_min: 2000, salary_max: 2000 }).salary).toBe(true);
    });

    it('fails the salary rule when a bound is missing or the range is reversed', () => {
        expect(previewPassed({ ...previewEmpty, salary_min: 2000 }).salary).toBe(false);
        expect(previewPassed({ ...previewEmpty, salary_max: 3000 }).salary).toBe(false);
        expect(previewPassed({ ...previewEmpty, salary_min: 3000, salary_max: 2000 }).salary).toBe(false);
    });

    it('passes the languages rule once one language is listed', () => {
        expect(previewPassed({ ...previewEmpty, languages: ['English'] }).languages).toBe(true);
    });

    it('passes the skills rule when a skill also appears in the stack, ignoring case and spacing', () => {
        const form = { ...previewEmpty, required_skills: ['React', 'Go'], technologies: [' react ', 'Docker'] };
        expect(previewPassed(form).skills).toBe(true);
    });

    it('fails the skills rule when the lists share nothing or one is empty', () => {
        expect(previewPassed({ ...previewEmpty, required_skills: ['React'], technologies: ['Docker'] }).skills).toBe(false);
        expect(previewPassed({ ...previewEmpty, required_skills: ['React'] }).skills).toBe(false);
        expect(previewPassed({ ...previewEmpty, technologies: ['React'] }).skills).toBe(false);
    });
});

describe('matchingCheckCopy (spec 024 phase 13)', () => {
    const id = (key: string) => key;

    it('gives every rule a bold lead, for both states', () => {
        for (const rule of ['salary', 'languages', 'skills'] as const) {
            for (const passed of [true, false]) {
                expect(matchingCheckCopy(rule, passed, id).lead.trim()).not.toBe('');
            }
        }
    });

    it('uses the board lead for the met salary and language rules', () => {
        expect(matchingCheckCopy('salary', true, id).lead).toBe('Salary range set.');
        expect(matchingCheckCopy('languages', true, id).lead).toBe('Languages listed.');
    });

    it('words an unmet rule differently from a met one', () => {
        for (const rule of ['salary', 'languages', 'skills'] as const) {
            expect(matchingCheckCopy(rule, false, id).lead).not.toBe(matchingCheckCopy(rule, true, id).lead);
        }
    });
});

describe('previewSalary (spec 020 phase 2)', () => {
    it('is null without any bound', () => {
        expect(previewSalary(previewEmpty)).toBeNull();
    });

    it('keeps the original currency and handles one-sided ranges', () => {
        expect(previewSalary({ ...previewEmpty, salary_min: 2000, salary_max: 3000, currency: 'USD' })).toEqual({
            min: 2000,
            max: 3000,
            currency: 'USD',
        });
        expect(previewSalary({ ...previewEmpty, salary_min: 2000 })).toEqual({ min: 2000, max: null, currency: 'EUR' });
    });

    it('adds period and basis only when the employer set them (spec 028 AC-2)', () => {
        expect(previewSalary({ ...previewEmpty, salary_min: 2000, salary_max: 3000, salary_period: 'year', salary_basis: 'gross' })).toEqual({
            min: 2000,
            max: 3000,
            currency: 'EUR',
            period: 'year',
            basis: 'gross',
        });
        expect(previewSalary({ ...previewEmpty, salary_min: 2000, salary_basis: 'net' })).toEqual({
            min: 2000,
            max: null,
            currency: 'EUR',
            basis: 'net',
        });
    });
});

describe('salary terms and vacancy term rows (spec 028 phase 2)', () => {
    const echo = (key: string, replacements?: Record<string, string | number>) =>
        key.replace(/:(\w+)/g, (_token, name: string) => String(replacements?.[name] ?? ''));
    const noTerms: VacancyTerms = {
        office_days: null,
        work_from_moldova: null,
        team_languages: null,
        interview_languages: null,
        hiring_stages: null,
    };
    const rowFor = (rows: ReturnType<typeof vacancyTermRows>, id: string) => rows.find((row) => row.id === id);

    it('writes the stated period and basis after the range, and nothing for a missing one', () => {
        expect(salaryTermsText({ period: 'month', basis: 'gross' }, echo)).toBe('/ month · gross');
        expect(salaryTermsText({ period: 'year' }, echo)).toBe('/ year');
        expect(salaryTermsText({ basis: 'net' }, echo)).toBe('net');
        // A salary saved before period existed must not read as "per month".
        expect(salaryTermsText({}, echo)).toBe('');
        expect(salaryTermsText({ period: 'fortnight', basis: 'pretax' }, echo)).toBe('');
    });

    it('labels every term of a vacancy saved before the terms existed as not stated', () => {
        const rows = vacancyTermRows({ salary: { original: {} }, terms: noTerms }, echo);

        expect(rows.map((row) => row.id)).toEqual([
            'salary_period',
            'salary_basis',
            'office_days',
            'work_from_moldova',
            'team_languages',
            'interview_languages',
            'hiring_stages',
        ]);
        expect(rows.every((row) => row.value === null && row.steps.length === 0)).toBe(true);
        expect(vacancyTermRows({ salary: null, terms: undefined }, echo).every((row) => row.value === null)).toBe(true);
    });

    it('leaves the salary rows out when no salary is published', () => {
        expect(vacancyTermRows({ salary: null, terms: noTerms }, echo).map((row) => row.id)).not.toContain('salary_period');
    });

    it('shows known values, treating zero office days and "not permitted" as known', () => {
        const rows = vacancyTermRows(
            {
                salary: { original: { period: 'month', basis: 'net' } },
                terms: {
                    office_days: 0,
                    work_from_moldova: false,
                    team_languages: ['English', 'Romanian'],
                    interview_languages: ['English'],
                    hiring_stages: ['Intro call', 'Technical interview'],
                },
            },
            echo,
        );

        expect(rowFor(rows, 'salary_period')?.value).toBe('Month');
        expect(rowFor(rows, 'salary_basis')?.value).toBe('Net');
        expect(rowFor(rows, 'office_days')?.value).toBe('No office days');
        expect(rowFor(rows, 'work_from_moldova')?.value).toBe('Not permitted');
        expect(rowFor(rows, 'team_languages')?.value).toBe('English, Romanian');
        expect(rowFor(rows, 'interview_languages')?.value).toBe('English');
        expect(rowFor(rows, 'hiring_stages')?.steps).toEqual(['Intro call', 'Technical interview']);
    });

    it('words office days in the singular and plural and permitted work from Moldova', () => {
        const withTerms = (terms: Partial<VacancyTerms>) => vacancyTermRows({ salary: null, terms: { ...noTerms, ...terms } }, echo);

        expect(rowFor(withTerms({ office_days: 1 }), 'office_days')?.value).toBe('1 day a week');
        expect(rowFor(withTerms({ office_days: 3 }), 'office_days')?.value).toBe('3 days a week');
        expect(rowFor(withTerms({ work_from_moldova: true }), 'work_from_moldova')?.value).toBe('Permitted');
    });
});

describe('conditionGroups (spec 028 AC-4)', () => {
    const echo = (key: string, replacements?: Record<string, string | number>) =>
        key.replace(/:(\w+)/g, (_token, name: string) => String(replacements?.[name] ?? ''));
    const condition = (over: Partial<VacancyCondition> & Pick<VacancyCondition, 'id' | 'status'>): VacancyCondition => ({
        vacancy: null,
        profile: null,
        reason: null,
        ...over,
    });

    it('gives no groups to a guest or an employer, whose conditions prop is null', () => {
        expect(conditionGroups(null, echo)).toEqual([]);
        expect(conditionGroups(undefined, echo)).toEqual([]);
        expect(conditionGroups({ matched: [], mismatched: [], clarify: [] }, echo)).toEqual([]);
    });

    it('keeps matched, differing and open items in separate groups, in that order', () => {
        const groups = conditionGroups(
            {
                clarify: [condition({ id: 'work_from_moldova', status: 'clarify', vacancy: true, reason: 'profile_unknown' })],
                mismatched: [condition({ id: 'team_languages', status: 'mismatched', vacancy: ['German'], profile: ['English'] })],
                matched: [condition({ id: 'office_days', status: 'matched', vacancy: 2, profile: ['hybrid'] })],
            },
            echo,
        );

        expect(groups.map((group) => group.status)).toEqual(['matched', 'mismatched', 'clarify']);
        expect(groups.map((group) => group.title)).toEqual(['Matches your profile', 'Differs from your profile', 'Needs clarification']);
        expect(groups[0].rows[0].text).toBe('Vacancy: 2 days a week. Your profile: Hybrid.');
        expect(groups[1].rows[0].text).toBe('Vacancy: German. Your profile: English.');
        expect(groups[1].rows[0].label).toBe('Team languages');
    });

    it('words open items by why they are open and never as a match', () => {
        const [group] = conditionGroups(
            {
                clarify: [
                    condition({ id: 'office_days', status: 'clarify', reason: 'vacancy_unstated' }),
                    condition({ id: 'team_languages', status: 'clarify', vacancy: ['English'], reason: 'profile_unstated' }),
                    condition({ id: 'salary', status: 'clarify', reason: 'profile_unknown' }),
                ],
            },
            echo,
        );

        expect(group.status).toBe('clarify');
        expect(group.rows[0].text).toBe('The employer has not stated this.');
        expect(group.rows[1].text).toBe('Vacancy: English. Your profile does not say this yet.');
        expect(group.rows[2].text).toBe('Your saved salary expectation has no currency, period or gross or net basis, so it cannot be compared.');
    });

    it('treats zero office days as a known value', () => {
        const [group] = conditionGroups({ matched: [condition({ id: 'office_days', status: 'matched', vacancy: 0, profile: ['remote'] })] }, echo);

        expect(group.rows[0].text).toBe('Vacancy: No office days. Your profile: Remote.');
    });
});

describe('pipeline header, funnel and filters (spec 021 phase 1)', () => {
    it('funnelTiles lists the six stages in order and fills the missing ones with zero', () => {
        expect(funnelTiles({ applied: 4, interview: 2 })).toEqual([
            { stage: 'applied', count: 4 },
            { stage: 'screening', count: 0 },
            { stage: 'interview', count: 2 },
            { stage: 'offer', count: 0 },
            { stage: 'hired', count: 0 },
            { stage: 'rejected', count: 0 },
        ]);
        expect(funnelTiles({}).map((tile) => tile.count)).toEqual([0, 0, 0, 0, 0, 0]);
    });

    it('funnelTiles ignores unknown stages and non-numeric counts', () => {
        expect(funnelTiles({ mystery: 9, applied: Number.NaN }).map((tile) => tile.count)).toEqual([0, 0, 0, 0, 0, 0]);
    });

    it('categoryChips lists the six categories best first with their counts and the active ones', () => {
        const chips = categoryChips({ excellent: 3, weak: 1, '': 5 }, ['weak']);

        expect(chips.map((chip) => chip.category)).toEqual(['excellent', 'strong', 'good', 'potential', 'weak', 'not_suitable']);
        expect(chips.map((chip) => chip.count)).toEqual([3, 0, 0, 0, 1, 0]);
        expect(chips.map((chip) => chip.active)).toEqual([false, false, false, false, true, false]);
    });

    it('categoryChips copes with missing data', () => {
        expect(categoryChips(undefined, undefined).every((chip) => chip.count === 0 && !chip.active)).toBe(true);
    });

    it('toggleCategory adds a missing category and removes a selected one without mutating', () => {
        const current = ['good'];

        expect(toggleCategory(current, 'weak')).toEqual(['good', 'weak']);
        expect(toggleCategory(current, 'good')).toEqual([]);
        expect(toggleCategory(undefined, 'good')).toEqual(['good']);
        expect(current).toEqual(['good']);
    });

    it('pipelineParams keeps the existing query params: category[] and sort, dropping empties', () => {
        expect(pipelineParams(['good', 'weak'], 'date')).toEqual({ category: ['good', 'weak'], sort: 'date' });
        expect(pipelineParams([], 'score_desc')).toEqual({ sort: 'score_desc' });
        expect(pipelineParams(undefined, '')).toEqual({});
    });
});

describe('pipeline list and detail (spec 021 phase 2)', () => {
    const rows = [{ application_id: 7 }, { application_id: 9 }, { application_id: 12 }];

    it('selectedApplicant finds the chosen row and falls back to the first', () => {
        expect(selectedApplicant(rows, 9)?.application_id).toBe(9);
        expect(selectedApplicant(rows, 99)?.application_id).toBe(7);
        expect(selectedApplicant(rows, null)?.application_id).toBe(7);
    });

    it('selectedApplicant is null for an empty list', () => {
        expect(selectedApplicant([], 9)).toBeNull();
    });

    it('canAct is false only for the closed stages', () => {
        expect(['applied', 'screening', 'interview', 'offer'].every((stage) => canAct(stage))).toBe(true);
        expect(canAct('rejected')).toBe(false);
        expect(canAct('hired')).toBe(false);
    });

    const reasonT = (key: string, replacements?: Record<string, string | number>) =>
        key.replace(/:(\w+)/g, (_, name: string) => String(replacements?.[name] ?? `:${name}`));

    it('reasonText turns the structured parts into a translated sentence', () => {
        const base = { reason: 'x' };

        expect(reasonText({ ...base, reason_parts: { strong: ['skills', 'stack'], gap: 'languages' } }, reasonT)).toBe(
            'Strong on Skills, Stack · Weak on Languages',
        );
        expect(reasonText({ ...base, reason_parts: { strong: ['skills'], gap: null } }, reasonT)).toBe('Strong on Skills');
        expect(reasonText({ ...base, reason_parts: { strong: [], gap: 'seniority' } }, reasonT)).toBe('Weak on Seniority');
        expect(reasonText({ ...base, reason_parts: { strong: [], gap: null } }, reasonT)).toBe('No factor stands out.');
    });

    it('reasonText is empty for an unscored applicant, whom the page shows as Pending', () => {
        expect(reasonText({ reason: 'Not scored yet.', reason_parts: { strong: [], gap: null } }, reasonT)).toBe('');
        expect(reasonText({ reason: 'Not scored yet.' }, reasonT)).toBe('');
    });
});

describe('previewTags (spec 020 phase 2)', () => {
    it('shows seniority, work type, employment and the stack without repeats', () => {
        const form = { ...previewEmpty, seniority: 'senior', work_type: 'remote', employment_type: 'full', technologies: ['docker', 'Docker', ' '] };
        expect(previewTags(form, (key: string) => key)).toEqual(['Senior', 'Remote', 'Full', 'Docker']);
    });
});

describe('verificationTimeline (spec 022)', () => {
    it('pending: submitted is done, review is current, verification is upcoming, no dates', () => {
        const steps = verificationTimeline('pending', null);
        expect(steps.map((s) => [s.id, s.state, s.date])).toEqual([
            ['submitted', 'done', null],
            ['review', 'current', null],
            ['outcome', 'upcoming', null],
        ]);
        expect(steps[2].outcome).toBe('verified');
    });

    it('verified: every step is done and the verified date sits on the last step only', () => {
        const steps = verificationTimeline('verified', '2026-05-04T09:00:00+00:00');
        expect(steps.map((s) => [s.id, s.state, s.date])).toEqual([
            ['submitted', 'done', null],
            ['review', 'done', null],
            ['outcome', 'done', '2026-05-04T09:00:00+00:00'],
        ]);
        expect(steps[2].outcome).toBe('verified');
    });

    it('verified without a stored date still shows done and no date', () => {
        const steps = verificationTimeline('verified', null);
        expect(steps[2]).toMatchObject({ state: 'done', date: null });
    });

    it('rejected: review is done and the last step is the rejected outcome with no date', () => {
        const steps = verificationTimeline('rejected', '2026-05-04T09:00:00+00:00');
        expect(steps.map((s) => [s.id, s.state, s.date])).toEqual([
            ['submitted', 'done', null],
            ['review', 'done', null],
            ['outcome', 'rejected', null],
        ]);
        expect(steps[2].outcome).toBe('rejected');
    });

    it('an unknown status is treated as pending', () => {
        expect(verificationTimeline('weird', null)[1].state).toBe('current');
    });
});

describe('companyPreview (spec 022)', () => {
    const empty = { name: '', description: '', size: '', website: '', mail: '', tel: '' };

    it('omits empty parts', () => {
        expect(companyPreview(empty)).toEqual({ name: null, description: null, size: null, website: null, mail: null, tel: null });
    });

    it('trims values and keeps what is typed', () => {
        expect(
            companyPreview({
                name: '  Acme  ',
                description: ' We build. ',
                size: '11-50',
                website: ' https://acme.test ',
                mail: 'hr@acme.test',
                tel: ' +373 600 ',
            }),
        ).toEqual({ name: 'Acme', description: 'We build.', size: '11-50', website: 'https://acme.test', mail: 'hr@acme.test', tel: '+373 600' });
    });
});

describe('response templates helpers (spec 023)', () => {
    it('orders the four templates invite, advance, request_info, reject whatever order they arrive in', () => {
        const rows = [{ type: 'advance' }, { type: 'invite' }, { type: 'reject' }, { type: 'request_info' }];

        expect(templateOrder(rows).map((i) => rows[i].type)).toEqual(['invite', 'advance', 'request_info', 'reject']);
    });

    it('keeps unknown types last and stable', () => {
        const rows = [{ type: 'x' }, { type: 'reject' }, { type: 'y' }, { type: 'invite' }];

        expect(templateOrder(rows)).toEqual([3, 1, 0, 2]);
    });

    it('fills every vacancy and company placeholder', () => {
        expect(fillPlaceholders('{vacancy} at {company}, {vacancy}', { vacancy: 'Dev', company: 'Acme' })).toBe('Dev at Acme, Dev');
    });

    it('builds a preview that updates with the typed text', () => {
        const values = { vacancy: SAMPLE_VACANCY, company: 'Acme' };
        const preview = templatePreview({ subject: ' Hello — {vacancy} ', body: 'Hi at {company}.\n\n\nSecond part\n' }, values);

        expect(preview.subject).toBe(`Hello — ${SAMPLE_VACANCY}`);
        expect(preview.paragraphs).toEqual(['Hi at Acme.', 'Second part']);
        expect(templatePreview({ subject: '', body: '' }, values)).toEqual({ subject: '', paragraphs: [] });
    });
});

describe('companyWording (spec 022, board wording)', () => {
    const echo = (key: string) => key;

    it('uses the board titles for the sections and the preview', () => {
        const w = companyWording(echo);
        expect(w.identity).toBe('Identity');
        expect(w.contact).toBe('Contact for candidates');
        expect(w.preview).toBe('Public preview');
        expect(w.verification).toBe('Verification');
    });

    it('names the middle timeline step after the administrator review', () => {
        expect(companyWording(echo).review).toBe('Reviewed by an administrator');
    });
});

describe('companyWebsiteHost (spec 024 phase 15)', () => {
    it('shows the site as the board does: no scheme, no www, no trailing slash', () => {
        expect(companyWebsiteHost('https://nordlane.example')).toBe('nordlane.example');
        expect(companyWebsiteHost('http://www.nordlane.example/')).toBe('nordlane.example');
        expect(companyWebsiteHost('nordlane.example/about')).toBe('nordlane.example/about');
    });

    it('keeps null for an empty value', () => {
        expect(companyWebsiteHost(null)).toBeNull();
        expect(companyWebsiteHost('  ')).toBeNull();
    });
});

describe('templatesWording (spec 023, board wording)', () => {
    it('uses the board heading for the candidate preview', () => {
        expect(templatesWording((key: string) => key).preview).toBe('How the candidate sees it');
    });

    it('uses the board subtitle', () => {
        expect(templatesWording((key: string) => key).subtitle).toBe('One-click candidate messages, sent from the pipeline.');
    });
});

describe('template tones and tags (spec 024 phase 16)', () => {
    const echo = (key: string) => key;

    it('tints each template as the board does', () => {
        expect(templateTone('invite')).toEqual({ background: 'rgba(45,212,164,0.12)', color: '#2DD4A4' });
        expect(templateTone('advance')).toEqual({ background: 'rgba(62,130,255,0.14)', color: '#8DB5FF' });
        expect(templateTone('request_info')).toEqual({ background: 'rgba(245,181,68,0.14)', color: '#F5B544' });
        expect(templateTone('reject')).toEqual({ background: '#22222B', color: '#B4B4BE' });
    });

    it('words the preview tag as the board does', () => {
        expect(templateTag('invite', echo)).toBe('Interview');
        expect(templateTag('advance', echo)).toBe('Next stage');
        expect(templateTag('request_info', echo)).toBe('Request info');
        expect(templateTag('reject', echo)).toBe('Declined');
    });
});

describe('job search matches the Jobs board (spec 024 phase 4)', () => {
    const echo = (key: string) => key;

    it('words the heading, the translation hint and the keyword note as the board does', () => {
        const copy = searchCopy(echo);
        expect(copy.eyebrow).toBe('Job search');
        expect(copy.titleLead).toBe('Find your next');
        expect(copy.titleAccent).toBe('IT job');
        expect(copy.hint).toBe('Job titles translated automatically');
        expect(copy.matchingOn).toBe('Matching on');
        expect(copy.skillsLabel).toBe('Skills & stack');
        expect(copy.editProfile).toBe('Edit profile');
        expect(copy.keywordNote).toBe('marks a keyword match — shown when the AI score is unavailable.');
        expect(copy.salariesIn).toBe('Salaries in');
        expect(copy.perMonth).toBe('month');
    });

    it('counts the jobs and says what the order is based on', () => {
        expect(resultsSummary(48, { ranked: true, keyword: false }, echo)).toEqual({ count: ':count jobs', note: 'ranked by your match' });
        expect(resultsSummary(1, { ranked: true, keyword: false }, echo)).toEqual({ count: ':count job', note: 'ranked by your match' });
        expect(resultsSummary(12, { ranked: false, keyword: true }, echo)).toEqual({ count: ':count jobs', note: '(keyword match)' });
        expect(resultsSummary(12, { ranked: false, keyword: false }, echo)).toEqual({ count: ':count jobs', note: null });
        expect(resultsSummary(0, { ranked: true, keyword: true }, echo).note).toBeNull();
    });

    it('tags a card with seniority, work type and employment, in that order', () => {
        const job = { seniority: 'senior', work_type: 'remote', employment_type: 'full' };
        expect(resultMetaTags(job, echo)).toEqual(['Senior', 'Remote', 'Full-time']);
        expect(resultMetaTags({ ...job, seniority: null, employment_type: 'part' }, echo)).toEqual(['Remote', 'Part-time']);
        expect(resultMetaTags({ seniority: null, work_type: null, employment_type: 'intern' }, echo)).toEqual(['Intern']);
        expect(resultMetaTags({ seniority: null, work_type: null, employment_type: null }, echo)).toEqual([]);
    });

    it('joins the candidate work types with a comma and a space, in the order given', () => {
        expect(workTypesLabel(['remote', 'hybrid'], echo)).toBe('Remote, Hybrid');
        expect(workTypesLabel(['remote', 'hybrid', 'office'], echo)).toBe('Remote, Hybrid, Office');
        expect(workTypesLabel(['office'], echo)).toBe('Office');
        expect(workTypesLabel([], echo)).toBe('');
        expect(workTypesLabel(undefined, echo)).toBe('');
    });

    it('lists the page numbers around the current page, with gaps as null', () => {
        expect(visiblePages(1, 1)).toEqual([1]);
        expect(visiblePages(2, 3)).toEqual([1, 2, 3]);
        expect(visiblePages(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
        expect(visiblePages(1, 20)).toEqual([1, 2, 3, null, 20]);
        expect(visiblePages(10, 20)).toEqual([1, null, 9, 10, 11, null, 20]);
        expect(visiblePages(20, 20)).toEqual([1, null, 18, 19, 20]);
        expect(visiblePages(4, 20)).toEqual([1, 2, 3, 4, 5, null, 20]);
    });
});

describe('Log in board wording (spec 024 phase 6)', () => {
    const identity = (key: string) => key;

    it('words the form side as the board does', () => {
        const copy = loginCopy(identity);
        expect(copy.title).toBe('Log in to your account');
        expect(copy.description).toBe('Enter your email and password below to log in');
        expect(copy.noAccount).toBe('Don’t have an account?');
        expect(copy.signUp).toBe('Sign up');
    });

    it('words the brand panel as the board does, with a labelled static sample', () => {
        const copy = loginBrandCopy(identity);
        expect(copy.initials).toBe('NS');
        expect(copy.jobTitle).toBe('Senior Frontend Engineer');
        expect(copy.jobMeta).toBe('Nordlane Software · Remote');
        expect(copy.score).toBe(94);
        expect(copy.matchLabel).toBe('Excellent match');
        expect(copy.matchReasons).toBe('React, TypeScript, English');
        expect(copy.headlineLead).toBe('Your next role is');
        expect(copy.headlineAccent).toBe('already ranked.');
        expect(copy.subline).toBe('Log in to see today’s matches.');
    });

    it('sends every string through t()', () => {
        const seen: string[] = [];
        const spy = (key: string) => {
            seen.push(key);
            return 'x:' + key;
        };
        const form = loginCopy(spy);
        const brand = loginBrandCopy(spy);
        expect(seen.length).toBeGreaterThan(10);
        expect(form.title.startsWith('x:')).toBe(true);
        expect(brand.jobTitle.startsWith('x:')).toBe(true);
    });
});

describe('Register board wording (spec 024 phase 7)', () => {
    const identity = (key: string) => key;

    it('words the form side as the board does, with the "I am" role choice (spec 026)', () => {
        const copy = registerCopy(identity);
        expect(copy.title).toBe('Create an account');
        expect(copy.description).toBe('Enter your details below to create your account');
        expect(copy.hasAccount).toBe('Already have an account?');
        expect(copy.logIn).toBe('Log in');
        expect(copy.iAm).toBe('I am');
        expect(copy.roles).toEqual([
            { value: 'candidate', title: 'Looking for a job', hint: 'Free, always' },
            { value: 'employer', title: 'Hiring', hint: 'Post and manage vacancies' },
        ]);
    });

    it('words the employer side of the brand panel as the board does', () => {
        const copy = registerEmployerBrandCopy(identity);
        expect(copy.cardTitle).toBe('Applicants · sorted by match');
        expect(copy.applicants).toEqual([
            { name: 'Mihai Ciobanu', score: 96, tone: '#2DD4A4' },
            { name: 'Elena Popescu', score: 84, tone: '#7DD87F' },
            { name: 'Andrei Guțu', score: 58, tone: '#F5B544' },
        ]);
        expect(copy.headlineLead).toBe('The best fit,');
        expect(copy.headlineAccent).toBe('on top.');
    });

    it('defaults the chosen role to candidate and only offers the two public roles', () => {
        expect(DEFAULT_REGISTER_ROLE).toBe('candidate');
        expect(registerCopy(identity).roles.map((role) => role.value)).toEqual(['candidate', 'employer']);
    });

    it('words the brand panel as the candidate side of the board', () => {
        const copy = registerBrandCopy(identity);
        expect(copy.steps).toEqual([
            { number: '01', label: 'Create your account' },
            { number: '02', label: 'Add skills, stack and languages' },
            { number: '03', label: 'Get a ranked feed of IT jobs' },
        ]);
        expect(copy.headlineLead).toBe('Stop scrolling.');
        expect(copy.headlineAccent).toBe('Start matching.');
    });

    it('sends every string through t()', () => {
        const spy = (key: string) => 'x:' + key;
        const form = registerCopy(spy);
        const brand = registerBrandCopy(spy);
        const employer = registerEmployerBrandCopy(spy);
        expect(form.iAm.startsWith('x:')).toBe(true);
        expect(form.roles.every((role) => role.title.startsWith('x:') && role.hint.startsWith('x:'))).toBe(true);
        expect(employer.cardTitle.startsWith('x:')).toBe(true);
        expect(employer.headlineAccent.startsWith('x:')).toBe(true);
        expect(form.hasAccount.startsWith('x:')).toBe(true);
        expect(brand.steps.every((step) => step.label.startsWith('x:'))).toBe(true);
        expect(brand.headlineAccent.startsWith('x:')).toBe(true);
    });
});

describe('My profile board helpers (spec 024 phase 9)', () => {
    const echo = (key: string, replacements?: Record<string, string | number>) =>
        Object.entries(replacements ?? {}).reduce((text, [name, value]) => text.replace(`:${name}`, String(value)), key);
    const full = {
        headline: 'Frontend Developer',
        bio: 'Six years in React.',
        skills: ['React'],
        technologies: ['Vite'],
        salary_min: 2800,
        salary_max: null,
        work_types: ['remote', 'hybrid'],
        github_url: null,
        linkedin_url: null,
        portfolio_url: 'https://example.com',
    };

    it('lists the four checklist rows of the board in order', () => {
        expect(strengthChecklist(full, echo).map((row) => row.label)).toEqual([
            'Headline and about',
            'Skills and stack',
            'Salary and work type',
            'Portfolio link',
        ]);
    });

    it('ticks a row only when everything it names is filled in', () => {
        expect(strengthChecklist(full, echo).map((row) => row.done)).toEqual([true, true, true, true]);
        expect(strengthChecklist({ ...full, bio: ' ' }, echo)[0].done).toBe(false);
        expect(strengthChecklist({ ...full, technologies: [] }, echo)[1].done).toBe(false);
        expect(strengthChecklist({ ...full, salary_min: null }, echo)[2].done).toBe(false);
        expect(strengthChecklist({ ...full, work_types: [] }, echo)[2].done).toBe(false);
        expect(strengthChecklist({ ...full, work_types: null }, echo)[2].done).toBe(false);
        expect(strengthChecklist({ ...full, work_types: ['office'] }, echo)[2].done).toBe(true);
        expect(strengthChecklist({ ...full, portfolio_url: null, github_url: 'https://github.com/a' }, echo)[3].done).toBe(true);
        expect(strengthChecklist({ ...full, portfolio_url: '' }, echo)[3].done).toBe(false);
    });

    it('leaves every row open without a saved profile', () => {
        expect(strengthChecklist(null, echo).map((row) => row.done)).toEqual([false, false, false, false]);
    });

    it('counts the steps left from the six strength fields', () => {
        expect(strengthSummary(100, echo)).toBe('Profile complete');
        expect(strengthSummary(83, echo)).toBe('One step from complete');
        expect(strengthSummary(80, echo)).toBe('One step from complete');
        expect(strengthSummary(50, echo)).toBe('3 steps from complete');
        expect(strengthSummary(0, echo)).toBe('6 steps from complete');
    });

    it('gives each match factor the board sentence', () => {
        expect(matchFactorDescription('skills', echo)).toBe('Compared with the vacancy’s required skills.');
        expect(matchFactorDescription('stack', echo)).toBe('Technologies you use against the team’s stack.');
        expect(matchFactorDescription('languages', echo)).toBe('Languages the employer asks for.');
        expect(matchFactorDescription('seniority', echo)).toBe('Your level and years against the role.');
    });
});

describe('my applications board fidelity (spec 024 phase 10)', () => {
    const view = (stage: string, reached?: string | null) => progressSteps(stage, reached).map((step) => `${step.stage}:${step.state}`);

    it('marks the steps before the current one done and the later ones upcoming', () => {
        expect(view('interview')).toEqual(['applied:done', 'screening:done', 'interview:current', 'offer:upcoming', 'hired:upcoming']);
        expect(view('applied')).toEqual(['applied:current', 'screening:upcoming', 'interview:upcoming', 'offer:upcoming', 'hired:upcoming']);
    });

    it('draws a rejected application grey through step two and names step two "rejected"', () => {
        expect(view('rejected')).toEqual(['applied:passed', 'rejected:rejected', 'interview:upcoming', 'offer:upcoming', 'hired:upcoming']);
    });

    it('stops a rejected application at the stage it reached when that is known', () => {
        expect(view('rejected', 'interview')).toEqual([
            'applied:passed',
            'screening:passed',
            'rejected:rejected',
            'offer:upcoming',
            'hired:upcoming',
        ]);
    });

    it('treats an unknown stage as all upcoming', () => {
        expect(view('bogus').every((step) => step.endsWith(':upcoming'))).toBe(true);
    });

    it('gives each stage of the board its own chip tint', () => {
        expect(stageChipTone('applied')).toEqual({ background: '#2a2a34', color: '#c9c9d1' });
        expect(stageChipTone('screening')).toEqual({ background: 'rgba(62,130,255,0.14)', color: '#8db5ff' });
        expect(stageChipTone('interview')).toEqual({ background: 'rgba(45,212,164,0.12)', color: '#2dd4a4' });
        expect(stageChipTone('offer')).toEqual({ background: 'rgba(245,181,68,0.14)', color: '#f5b544' });
        expect(stageChipTone('rejected')).toEqual({ background: '#1c1c25', color: '#9a9aa6' });
    });

    it('reads hired as success green and falls back to the applied tint', () => {
        expect(stageChipTone('hired')).toEqual(stageChipTone('interview'));
        expect(stageChipTone('bogus')).toEqual(stageChipTone('applied'));
    });
});

describe('employer vacancies board helpers (spec 024 phase 12)', () => {
    it('tints the status chip: published green, closed muted, draft grey', () => {
        expect(vacancyStatusTone('published')).toEqual({ background: 'rgba(45,212,164,0.12)', color: '#2dd4a4' });
        expect(vacancyStatusTone('closed')).toEqual({ background: '#1a1a20', color: '#9a9aa6' });
        expect(vacancyStatusTone('draft')).toEqual({ background: '#22222b', color: '#c9c9d1' });
        expect(vacancyStatusTone('bogus')).toEqual(vacancyStatusTone('draft'));
    });

    it('shows Pipeline once a vacancy has left draft, Publish until it is published, Close while it is', () => {
        expect(rowActions('draft')).toEqual({ pipeline: false, publish: true, close: false });
        expect(rowActions('published')).toEqual({ pipeline: true, publish: false, close: true });
        expect(rowActions('closed')).toEqual({ pipeline: true, publish: true, close: false });
    });

    it('colours the top match by category while open, grey when closed, muted when there is none', () => {
        expect(topMatchColor('published', 96)).toBe('var(--match-excellent)');
        expect(topMatchColor('published', 88)).toBe('var(--match-strong)');
        expect(topMatchColor('closed', 91)).toBe('#9a9aa6');
        expect(topMatchColor('published', null)).toBe('#8b8b96');
    });

    it('draws a dash for the counts of a draft that has none, and the number otherwise', () => {
        expect(countCell('draft', 0, String)).toBe('—');
        expect(countCell('draft', 3, String)).toBe('3');
        expect(countCell('published', 0, String)).toBe('0');
    });

    it('joins the line under a title with the board separator and skips what is missing', () => {
        expect(metaLine(['Remote', 'Senior', '2 800 – 3 600 EUR'])).toBe('Remote · Senior · 2 800 – 3 600 EUR');
        expect(metaLine([null, 'Mid', undefined, ''])).toBe('Mid');
        expect(metaLine([])).toBe('');
    });
});

describe('pipeline board (spec 024 phase 14)', () => {
    it('funnelBarHeight scales a count against the largest stage over the 44 px track, never under 4 px', () => {
        expect(funnelBarHeight(12, 12)).toBe(44);
        expect(funnelBarHeight(6, 12)).toBe(22);
        expect(funnelBarHeight(1, 12)).toBe(4);
        expect(funnelBarHeight(0, 12)).toBe(4);
        expect(funnelBarHeight(0, 0)).toBe(4);
    });

    it('funnelColor gives each stage its own bar colour', () => {
        expect(funnelColor('applied')).toBe('#45454f');
        expect(funnelColor('screening')).toBe('#3e82ff');
        expect(funnelColor('interview')).toBe('#2dd4a4');
        expect(funnelColor('offer')).toBe('#f5b544');
        expect(funnelColor('hired')).toBe('#7dd87f');
        expect(funnelColor('rejected')).toBe('#34343f');
        expect(funnelColor('mystery')).toBe('#45454f');
    });

    it('applicantTone is stable for a name and always one of the board tones', () => {
        const tone = applicantTone('Mihai Ciobanu');

        expect(applicantTone('Mihai Ciobanu')).toEqual(tone);
        expect(tone.background).toMatch(/^#[0-9a-f]{6}$/i);
        expect(tone.color).toMatch(/^#[0-9a-f]{6}$/i);

        const names = ['Ion Sârbu', 'Elena Popescu', 'Cristina Lungu', 'Andrei Guțu', 'Victor Moraru', 'Ana Rusu', 'Dan'];
        expect(new Set(names.map((name) => applicantTone(name).background)).size).toBeGreaterThan(1);
        expect(applicantTone(null)).toBeDefined();
    });

    it('PIPELINE_SORTS lists the sorts the server understands, best match first', () => {
        expect([...PIPELINE_SORTS]).toEqual(['score_desc', 'date', 'stage']);
    });
});

describe('toggleWorkType (the Profile work-type multi-toggle)', () => {
    it('turns a work type on and keeps the order remote, hybrid, office', () => {
        expect(toggleWorkType([], 'hybrid')).toEqual(['hybrid']);
        expect(toggleWorkType(['hybrid'], 'remote')).toEqual(['remote', 'hybrid']);
        expect(toggleWorkType(['remote', 'hybrid'], 'office')).toEqual(['remote', 'hybrid', 'office']);
    });

    it('turns a pressed work type off, down to none', () => {
        expect(toggleWorkType(['remote', 'hybrid', 'office'], 'hybrid')).toEqual(['remote', 'office']);
        expect(toggleWorkType(['office'], 'office')).toEqual([]);
    });

    it('does not mutate the previous selection', () => {
        const before = ['remote'];
        toggleWorkType(before, 'office');
        expect(before).toEqual(['remote']);
    });
});

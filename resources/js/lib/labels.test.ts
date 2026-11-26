import { translate, type Translations } from '@/lib/i18n';
import { addChips, nextSegmentIndex, removeLastChip } from '@/lib/input-logic';
import {
    categoryColor,
    categoryForScore,
    factorColor,
    matchCategoryLabel,
    matchFactorLabel,
    stageLabel,
    STEP_STAGES,
    stepStates,
    vacancyStatusLabel,
    verificationStatusLabel,
} from '@/lib/labels';
import { footerGroups, headerAction, headerNav, settingsChipText } from '@/lib/shell-nav';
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
        expect(headerAction(null, identity)).toEqual({ kind: 'join', label: 'Join us', href: '/login' });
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
        expect(settingsChipText({ language: 'ro', currency: 'USD' }, identity)).toBe('Romanian · $ USD');
        expect(settingsChipText(undefined, identity)).toBe('English · € EUR');
    });
});

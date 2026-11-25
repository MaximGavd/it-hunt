import { translate, type Translations } from '@/lib/i18n';
import { matchCategoryLabel, matchFactorLabel, stageLabel, vacancyStatusLabel, verificationStatusLabel } from '@/lib/labels';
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

/** Pure helpers for the single vacancy page: header tags and the have-or-lack skill marks (spec 012). */

import { type TranslateFn } from '@/lib/i18n';
import { formatTag, vacancyTagLabel } from '@/lib/labels';
import { resultMetaTags } from '@/lib/search-filters';

export type SkillState = 'have' | 'lack' | 'unknown';

export interface SkillMark {
    label: string;
    state: SkillState;
}

/** The part of the `match` prop the skill marks read. */
export interface SkillMatch {
    matched?: string[] | null;
    missing?: string[] | null;
}

const key = (value: string) => value.trim().toLowerCase();

/**
 * Required skills with a have-or-lack state from `match.matched` and `match.missing`
 * (compared case-insensitively). Without a match, or when the matcher listed a skill in
 * neither list, the state is `unknown` and no mark is shown. A skill in both lists counts
 * as `have`, as in the matcher. Blanks and duplicates are dropped; labels use `formatTag`.
 */
export function skillMarks(skills: string[] | null | undefined, match: SkillMatch | null | undefined): SkillMark[] {
    const have = new Set((match?.matched ?? []).map(key));
    const lack = new Set((match?.missing ?? []).map(key));
    const seen = new Set<string>();
    const marks: SkillMark[] = [];

    for (const raw of skills ?? []) {
        const id = key(raw);
        if (id === '' || seen.has(id)) continue;
        seen.add(id);
        marks.push({ label: formatTag(raw), state: have.has(id) ? 'have' : lack.has(id) ? 'lack' : 'unknown' });
    }

    return marks;
}

/**
 * Tags under the title: seniority, work type and employment type as interface text,
 * then the stack, capitalised and without repeats (design-rules §3.6, §4.3).
 */
export function headerTags(
    vacancy: {
        seniority?: string | null;
        work_type?: string | null;
        employment_type?: string | null;
        technologies?: string[] | null;
    },
    t: TranslateFn,
): string[] {
    const tags = [vacancy.seniority, vacancy.work_type, vacancy.employment_type].filter((v): v is string => !!v).map((v) => vacancyTagLabel(v, t));
    const seen = new Set<string>();

    for (const raw of vacancy.technologies ?? []) {
        const id = key(raw);
        if (id === '' || seen.has(id)) continue;
        seen.add(id);
        tags.push(formatTag(raw));
    }

    return tags;
}

/**
 * The header tags of the Vacancy board: seniority, work type and employment type
 * (`primary`, filled chips), then the stack (`stack`, outlined, capitalised, no repeats).
 */
export function boardTags(
    vacancy: {
        seniority?: string | null;
        work_type?: string | null;
        employment_type?: string | null;
        technologies?: string[] | null;
    },
    t: TranslateFn,
): { primary: string[]; stack: string[] } {
    const seen = new Set<string>();
    const stack: string[] = [];

    for (const raw of vacancy.technologies ?? []) {
        const id = key(raw);
        if (id === '' || seen.has(id)) continue;
        seen.add(id);
        stack.push(formatTag(raw));
    }

    const primary = resultMetaTags(
        { seniority: vacancy.seniority ?? null, work_type: vacancy.work_type ?? null, employment_type: vacancy.employment_type ?? null },
        t,
    );

    return { primary, stack };
}

/** The part of the `match` prop the factor notes read. */
export interface FactorMatch extends SkillMatch {
    factors?: Record<string, number> | null;
}

/**
 * One short note per match factor, built from the vacancy and `match.matched` and
 * `match.missing` (spec 012 T003). Skills, stack and languages name what is not on the
 * profile, or say all of it is. A list the vacancy leaves empty, or one the matcher did not
 * classify, gets no note. Seniority names the level the role asks for.
 */
export function factorNotes(
    vacancy: { required_skills?: string[] | null; technologies?: string[] | null; languages?: string[] | null; seniority?: string | null },
    match: FactorMatch | null | undefined,
    t: TranslateFn,
): Record<string, string> {
    const notes: Record<string, string> = {};
    const factors = match?.factors;
    if (!match || !factors) return notes;

    const have = new Set((match.matched ?? []).map(key));
    const lack = new Set((match.missing ?? []).map(key));

    const listNote = (factor: string, items: string[] | null | undefined) => {
        if (!(factor in factors)) return;
        const seen = new Set<string>();
        const unique = (items ?? []).filter((raw) => {
            const id = key(raw);
            if (id === '' || seen.has(id)) return false;
            seen.add(id);
            return true;
        });
        const lacking = unique.filter((raw) => lack.has(key(raw)) && !have.has(key(raw)));
        if (lacking.length > 0) {
            notes[factor] = t('Not on your profile: :items', { items: lacking.map(formatTag).join(', ') });
        } else if (unique.some((raw) => have.has(key(raw)))) {
            notes[factor] = t('All on your profile');
        }
    };

    listNote('skills', vacancy.required_skills);
    listNote('stack', vacancy.technologies);
    listNote('languages', vacancy.languages);

    if ('seniority' in factors && vacancy.seniority) {
        notes.seniority = t('The role asks for the :level level', { level: vacancyTagLabel(vacancy.seniority, t) });
    }

    return notes;
}

export type ApplyPanelState = 'closed' | 'applied' | 'employer' | 'guest' | 'candidate' | 'none';

/** Which side-column state the vacancy page shows: one of the five, closed first (spec 012 T003 to T005). */
export function applyPanelState(input: {
    status: string;
    alreadyApplied: boolean;
    canApply: boolean;
    isCandidate: boolean;
    isGuest: boolean;
}): ApplyPanelState {
    if (input.status === 'closed') return 'closed';
    if (input.alreadyApplied) return 'applied';
    if (!input.canApply) return 'none';
    if (!input.isCandidate) return 'employer';
    return input.isGuest ? 'guest' : 'candidate';
}

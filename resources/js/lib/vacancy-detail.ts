/** Pure helpers for the single vacancy page: header tags and the have-or-lack skill marks (spec 012). */

import { type TranslateFn } from '@/lib/i18n';
import { formatTag, vacancyTagLabel } from '@/lib/labels';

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

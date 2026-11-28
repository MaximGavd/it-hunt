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

/** `salary_period` as the lowercase word that follows "/" ("month"); an absent or unknown value is `null`, never a default. */
export function salaryPeriodLabel(period: string | null | undefined, t: TranslateFn): string | null {
    switch (period) {
        case 'hour':
            return t('hour');
        case 'day':
            return t('day');
        case 'month':
            return t('month');
        case 'year':
            return t('year');
        default:
            return null;
    }
}

/** `salary_basis` as a lowercase word ("gross"); an absent or unknown value is `null`. */
export function salaryBasisLabel(basis: string | null | undefined, t: TranslateFn): string | null {
    switch (basis) {
        case 'gross':
            return t('gross');
        case 'net':
            return t('net');
        default:
            return null;
    }
}

/**
 * The words after a salary range, "/ month · gross", from what the employer stated. A missing
 * period or basis is left out, never defaulted; with neither the text is empty.
 */
export function salaryTermsText(original: { period?: string | null; basis?: string | null }, t: TranslateFn): string {
    const period = salaryPeriodLabel(original.period, t);

    return [period === null ? null : `/ ${period}`, salaryBasisLabel(original.basis, t)].filter((part) => part !== null).join(' · ');
}

/** The pilot terms of the `vacancy.terms` prop (spec 028); `null` always means the employer has not said. */
export interface VacancyTerms {
    office_days: number | null;
    work_from_moldova: boolean | null;
    team_languages: string[] | null;
    interview_languages: string[] | null;
    hiring_stages: string[] | null;
}

export interface VacancyTermRow {
    id: string;
    label: string;
    /** The known value as text, or `null` when it is not stated (the page then writes "Not stated"). */
    value: string | null;
    /** Hiring stages in the order the employer gave them; empty for every other row. */
    steps: string[];
}

/**
 * The rows of the "Vacancy terms" card (spec 028 AC-2, AC-3): salary period and tax basis when a
 * salary is published, then office days, work from Moldova, team and interview languages and hiring
 * stages. A zero is a known value ("No office days"), `false` is "Not permitted"; only `null` is unknown.
 */
export function vacancyTermRows(
    input: { salary: { original: { period?: string | null; basis?: string | null } } | null; terms: VacancyTerms | null | undefined },
    t: TranslateFn,
): VacancyTermRow[] {
    const terms = input.terms;
    const row = (id: string, label: string, value: string | null, steps: string[] = []): VacancyTermRow => ({ id, label, value, steps });
    const list = (items: string[] | null | undefined) => (items && items.length > 0 ? items.join(', ') : null);
    const rows: VacancyTermRow[] = [];

    if (input.salary) {
        const period = salaryPeriodLabel(input.salary.original.period, t);
        const basis = salaryBasisLabel(input.salary.original.basis, t);
        rows.push(row('salary_period', t('Salary period'), period === null ? null : formatTag(period)));
        rows.push(row('salary_basis', t('Gross or net'), basis === null ? null : formatTag(basis)));
    }

    const days = terms?.office_days;
    rows.push(
        row(
            'office_days',
            t('Office days'),
            days === null || days === undefined
                ? null
                : days === 0
                  ? t('No office days')
                  : days === 1
                    ? t(':count day a week', { count: days })
                    : t(':count days a week', { count: days }),
        ),
    );
    rows.push(
        row(
            'work_from_moldova',
            t('Work from Moldova'),
            terms?.work_from_moldova === null || terms?.work_from_moldova === undefined
                ? null
                : terms.work_from_moldova
                  ? t('Permitted')
                  : t('Not permitted'),
        ),
    );
    rows.push(row('team_languages', t('Team languages'), list(terms?.team_languages)));
    rows.push(row('interview_languages', t('Interview languages'), list(terms?.interview_languages)));

    const stages = (terms?.hiring_stages ?? []).filter((stage) => stage.trim() !== '');
    rows.push(row('hiring_stages', t('Hiring stages'), stages.length > 0 ? stages.join(', ') : null, stages));

    return rows;
}

export type ConditionStatus = 'matched' | 'mismatched' | 'clarify';

/** One item of the `conditions` prop (spec 028 AC-4); only ever sent to the signed-in candidate. */
export interface VacancyCondition {
    id: string;
    status: ConditionStatus;
    vacancy: string | number | boolean | string[] | null;
    profile: string[] | null;
    /** Why a `clarify` item is open: `vacancy_unstated`, `profile_unstated` or `profile_unknown`; `null` otherwise. */
    reason: string | null;
}

export type VacancyConditions = Partial<Record<ConditionStatus, VacancyCondition[]>>;

export interface ConditionRow {
    id: string;
    label: string;
    /** One sentence saying what was compared, or what is missing for a clarification. */
    text: string;
}

export interface ConditionGroup {
    status: ConditionStatus;
    title: string;
    rows: ConditionRow[];
}

const CONDITION_LABELS: Record<string, string> = {
    work_type: 'Work format',
    office_days: 'Office days',
    work_from_moldova: 'Work from Moldova',
    team_languages: 'Team languages',
    interview_languages: 'Interview languages',
    salary: 'Salary',
};

const asList = (value: unknown): string[] => (Array.isArray(value) ? value.map((item) => String(item)) : []);

/** The vacancy side of a condition as words, e.g. "2 days a week" or "English, Romanian". */
function vacancyValueText(condition: VacancyCondition, t: TranslateFn): string {
    const value = condition.vacancy;

    switch (condition.id) {
        case 'work_type':
            return typeof value === 'string' ? vacancyTagLabel(value, t) : '';
        case 'office_days':
            return value === 0
                ? t('No office days')
                : typeof value === 'number'
                  ? value === 1
                      ? t(':count day a week', { count: value })
                      : t(':count days a week', { count: value })
                  : '';
        case 'work_from_moldova':
            return value === true ? t('Permitted') : value === false ? t('Not permitted') : '';
        default:
            return asList(value).join(', ');
    }
}

function profileValueText(condition: VacancyCondition, t: TranslateFn): string {
    const list = asList(condition.profile);

    return condition.id === 'work_type' || condition.id === 'office_days' ? list.map((item) => vacancyTagLabel(item, t)).join(', ') : list.join(', ');
}

/** The sentence for one open item, named by why it is open and never by a guessed value. */
function clarifyText(condition: VacancyCondition, t: TranslateFn): string {
    if (condition.reason === 'vacancy_unstated') {
        return t('The employer has not stated this.');
    }
    if (condition.reason === 'profile_unstated') {
        return t('Your profile does not say this yet.');
    }

    return condition.id === 'salary'
        ? t('Your saved salary expectation has no currency, period or gross or net basis, so it cannot be compared.')
        : t('Your profile does not store this, so ask the employer.');
}

/**
 * The three groups of the "How you fit the terms" card (spec 028 AC-4): what matches the saved
 * profile, what differs from it, and what needs clarification, in that order. Empty groups are left
 * out, and a missing `conditions` prop (a guest, an employer) gives no groups at all. A difference is
 * worded neutrally and never placed with the open questions.
 */
export function conditionGroups(conditions: VacancyConditions | null | undefined, t: TranslateFn): ConditionGroup[] {
    if (!conditions) return [];

    const titles: Record<ConditionStatus, string> = {
        matched: t('Matches your profile'),
        mismatched: t('Differs from your profile'),
        clarify: t('Needs clarification'),
    };
    const groups: ConditionGroup[] = [];

    for (const status of ['matched', 'mismatched', 'clarify'] as const) {
        const rows = (conditions[status] ?? []).map((condition): ConditionRow => {
            const label = t(CONDITION_LABELS[condition.id] ?? condition.id);
            const theirs = vacancyValueText(condition, t);
            const yours = profileValueText(condition, t);
            const text =
                status === 'clarify'
                    ? [theirs === '' ? null : t('Vacancy: :value.', { value: theirs }), clarifyText(condition, t)]
                          .filter((part) => part !== null)
                          .join(' ')
                    : t('Vacancy: :vacancy. Your profile: :profile.', { vacancy: theirs, profile: yours });

            return { id: condition.id, label, text };
        });

        if (rows.length > 0) groups.push({ status, title: titles[status], rows });
    }

    return groups;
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

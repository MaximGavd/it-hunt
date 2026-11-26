/** Pure helpers for the live preview and the Matching check beside the vacancy form (spec 020). */

import { type TranslateFn } from '@/lib/i18n';
import { type SalaryOriginal } from '@/lib/use-display-salary';
import { headerTags } from '@/lib/vacancy-detail';
import { type VacancyFormValues } from '@/lib/vacancy-form';

export type MatchingCheckId = 'salary' | 'languages' | 'skills';

export interface MatchingCheck {
    id: MatchingCheckId;
    passed: boolean;
}

const key = (value: string) => value.trim().toLowerCase();

/**
 * The three deterministic Matching checks, computed from the form values. Advice only:
 * they never block saving. Salary needs both bounds with min not above max; languages
 * needs one entry; skills needs one required skill that is also in the stack (case and
 * spacing ignored).
 */
export function matchingChecks(form: VacancyFormValues): MatchingCheck[] {
    const stack = new Set(form.technologies.map(key).filter((v) => v !== ''));
    const min = form.salary_min;
    const max = form.salary_max;

    return [
        { id: 'salary', passed: min !== '' && max !== '' && Number(min) <= Number(max) },
        { id: 'languages', passed: form.languages.some((v) => key(v) !== '') },
        { id: 'skills', passed: form.required_skills.some((v) => stack.has(key(v))) },
    ];
}

/** The salary as candidates see it: original bounds and currency, or null when none is set. */
export function previewSalary(form: VacancyFormValues): SalaryOriginal | null {
    const min = form.salary_min === '' ? null : Number(form.salary_min);
    const max = form.salary_max === '' ? null : Number(form.salary_max);

    if (min === null && max === null) {
        return null;
    }

    return { min, max, currency: form.currency || null };
}

/** Tags under the title, the same ones the vacancy page draws. */
export function previewTags(form: VacancyFormValues, t: TranslateFn): string[] {
    return headerTags(
        {
            seniority: form.seniority || null,
            work_type: form.work_type || null,
            employment_type: form.employment_type || null,
            technologies: form.technologies,
        },
        t,
    );
}

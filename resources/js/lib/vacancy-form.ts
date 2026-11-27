export interface VacancyFormValues {
    title: string;
    description: string;
    required_skills: string[];
    technologies: string[];
    seniority: string;
    languages: string[];
    salary_min: number | '';
    salary_max: number | '';
    currency: string;
    /** hour, day, month or year; empty = not stated (spec 028). */
    salary_period: string;
    /** gross or net; empty = not stated. */
    salary_basis: string;
    work_type: string;
    /** Office days a week, 0 to 7; empty = not stated. */
    office_days: number | '';
    /** `yes` or `no`; empty = not stated. */
    work_from_moldova: string;
    team_languages: string[];
    interview_languages: string[];
    hiring_stages: string[];
    employment_type: string;
    location: string;
}

export interface VacancyPayload {
    title: string;
    description: string;
    required_skills: string[];
    technologies: string[];
    seniority: string | null;
    languages: string[];
    salary_min: number | null;
    salary_max: number | null;
    currency: string | null;
    salary_period: string | null;
    salary_basis: string | null;
    work_type: string | null;
    office_days: number | null;
    work_from_moldova: boolean | null;
    team_languages: string[];
    interview_languages: string[];
    hiring_stages: string[];
    employment_type: string | null;
    location: string | null;
}

/**
 * The create and update contract: chip arrays go through as they are, empty optional values become null.
 * An unset pilot term (spec 028) is sent as null, so the server keeps it unknown rather than inventing one.
 */
export function buildVacancyPayload(form: VacancyFormValues): VacancyPayload {
    return {
        title: form.title,
        description: form.description,
        required_skills: form.required_skills,
        technologies: form.technologies,
        seniority: form.seniority || null,
        languages: form.languages,
        salary_min: form.salary_min === '' ? null : Number(form.salary_min),
        salary_max: form.salary_max === '' ? null : Number(form.salary_max),
        currency: form.currency || null,
        salary_period: form.salary_period || null,
        salary_basis: form.salary_basis || null,
        work_type: form.work_type || null,
        office_days: form.office_days === '' ? null : Number(form.office_days),
        work_from_moldova: form.work_from_moldova === 'yes' ? true : form.work_from_moldova === 'no' ? false : null,
        team_languages: form.team_languages,
        interview_languages: form.interview_languages,
        hiring_stages: form.hiring_stages,
        employment_type: form.employment_type || null,
        location: form.location || null,
    };
}

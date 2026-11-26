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
    work_type: string;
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
    work_type: string | null;
    employment_type: string | null;
    location: string | null;
}

/** The create and update contract: chip arrays go through as they are, empty optional values become null. */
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
        work_type: form.work_type || null,
        employment_type: form.employment_type || null,
        location: form.location || null,
    };
}

import { type TranslateFn } from '@/lib/i18n';

/**
 * Tag/label formatter (design-rules §3.6, decision Q6):
 * first-letter-only capitalization via formatter — NOT CSS text-transform.
 * "remote" → "Remote", "full-time" → "Full-time", "not_suitable" → "Not suitable".
 */
export function formatTag(value: string | null | undefined): string {
    if (!value) return '';
    const label = value.replaceAll('_', ' ').trim();
    return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * Vacancy seniority / work type / employment type as interface text in the
 * active language (spec 005, FR-401). Literal `t()` keys keep every label
 * visible to `i18n:check`; an unknown value falls back to `formatTag`.
 * Values are those accepted by Employer\VacancyController.
 */
export function vacancyTagLabel(value: string | null | undefined, t: TranslateFn): string {
    switch (value) {
        case 'junior':
            return t('Junior');
        case 'mid':
            return t('Mid');
        case 'senior':
            return t('Senior');
        case 'lead':
            return t('Lead');
        case 'remote':
            return t('Remote');
        case 'hybrid':
            return t('Hybrid');
        case 'office':
            return t('Office');
        case 'full':
            return t('Full');
        case 'part':
            return t('Part');
        case 'contract':
            return t('Contract');
        case 'intern':
            return t('Intern');
        default:
            return formatTag(value);
    }
}

/**
 * Pipeline stage (`applications.stage`) as interface text in the active
 * language (spec 005, FR-441). Stage values come from ApplicationActionController.
 */
export function stageLabel(value: string | null | undefined, t: TranslateFn): string {
    switch (value) {
        case 'applied':
            return t('Applied');
        case 'screening':
            return t('Screening');
        case 'interview':
            return t('Interview');
        case 'offer':
            return t('Offer');
        case 'hired':
            return t('Hired');
        case 'rejected':
            return t('Rejected');
        default:
            return formatTag(value);
    }
}

/** AI match category (`applications.ai_category`) as interface text (FR-441). */
export function matchCategoryLabel(value: string | null | undefined, t: TranslateFn): string {
    switch (value) {
        case 'excellent':
            return t('Excellent');
        case 'strong':
            return t('Strong');
        case 'good':
            return t('Good');
        case 'potential':
            return t('Potential');
        case 'weak':
            return t('Weak');
        case 'not_suitable':
            return t('Not suitable');
        default:
            return formatTag(value);
    }
}

/** Match-score factor names produced by the matchers (`ai_factors` keys) as interface text (FR-441). */
export function matchFactorLabel(value: string, t: TranslateFn): string {
    switch (value) {
        case 'skills':
            return t('Skills');
        case 'stack':
            return t('Stack');
        case 'languages':
            return t('Languages');
        case 'seniority':
            return t('Seniority');
        default:
            return formatTag(value);
    }
}

/** Vacancy lifecycle status (`vacancies.status`) as interface text (FR-441). */
export function vacancyStatusLabel(value: string | null | undefined, t: TranslateFn): string {
    switch (value) {
        case 'draft':
            return t('Draft');
        case 'published':
            return t('Published');
        case 'closed':
            return t('Closed');
        default:
            return formatTag(value);
    }
}

/** Company verification status (`companies.verification_status`) as interface text (FR-441). */
export function verificationStatusLabel(value: string | null | undefined, t: TranslateFn): string {
    switch (value) {
        case 'pending':
            return t('Pending');
        case 'verified':
            return t('Verified');
        case 'rejected':
            return t('Rejected');
        default:
            return formatTag(value);
    }
}

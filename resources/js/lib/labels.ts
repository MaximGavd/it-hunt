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

/**
 * Employer message type (`notifications.type`, "application.<action>" from
 * ApplicationActionController) as a short chip label. Invitations and rejections name the stage they
 * move to; everything else is the generic "Message". Only existing catalogue keys are used, because
 * the shared translation payload is at its size budget (NFR-400).
 */
export function messageTypeLabel(value: string | null | undefined, t: TranslateFn): string {
    switch (value) {
        case 'application.invite':
            return t('Interview');
        case 'application.reject':
            return t('Rejected');
        default:
            return t('Message');
    }
}

/** Describe the action or recorded stage independently of employer-written message text. */
export function applicationNotificationLabel(type: string, stage: string | null | undefined, t: TranslateFn): string {
    switch (type) {
        case 'application.invite':
            return t('Interview invitation');
        case 'application.reject':
            return t('Rejected');
        case 'application.request_info':
            return t('Information requested');
        case 'application.advance':
            return stage ? stageLabel(stage, t) : t('Application updated');
        default:
            return t('Message');
    }
}

export const STEP_STAGES = ['applied', 'screening', 'interview', 'offer', 'hired'] as const;

export type StepState = 'done' | 'current' | 'upcoming' | 'rejected';

/**
 * State of each StepTrack step for an application at `stage`. A rejected application
 * stops at `reachedStage` (the last stage it got to); without one it stops at the first step.
 */
export function stepStates(
    stage: string | null | undefined,
    reachedStage?: string | null,
): { stage: (typeof STEP_STAGES)[number]; state: StepState }[] {
    const order: readonly string[] = STEP_STAGES;
    const known = order.indexOf(stage ?? '');
    const reached = Math.max(0, order.indexOf(reachedStage ?? ''));

    return STEP_STAGES.map((step, index) => {
        let state: StepState = 'upcoming';
        if (stage === 'rejected') {
            state = index < reached ? 'done' : index === reached ? 'rejected' : 'upcoming';
        } else if (known >= 0) {
            state = index < known ? 'done' : index === known ? 'current' : 'upcoming';
        }
        return { stage: step, state };
    });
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

/** One-line explanation of how a factor counts towards the match score. */
export function matchFactorDescription(value: string, t: TranslateFn): string {
    switch (value) {
        case 'skills':
            return t('Compared with the vacancy’s required skills.');
        case 'stack':
            return t('Technologies you use against the team’s stack.');
        case 'languages':
            return t('Languages the employer asks for.');
        case 'seniority':
            return t('Your level and years against the role.');
        default:
            return '';
    }
}

export type MatchCategory = 'excellent' | 'strong' | 'good' | 'potential' | 'weak' | 'not_suitable';

/**
 * 0-100 score to its category band. Mirrors `MatchResult::categoryFor`
 * (spec 002 FR-140); out-of-range scores are clamped, a missing or NaN
 * score gives `null`.
 */
export function categoryForScore(score: number | null | undefined): MatchCategory | null {
    if (score === null || score === undefined || Number.isNaN(score)) return null;
    const s = Math.min(100, Math.max(0, score));
    if (s >= 90) return 'excellent';
    if (s >= 80) return 'strong';
    if (s >= 70) return 'good';
    if (s >= 55) return 'potential';
    if (s >= 40) return 'weak';
    return 'not_suitable';
}

/** Match category to its match-scale CSS variable; unknown or missing is the neutral grey. */
export function categoryColor(category: string | null | undefined): string {
    switch (category) {
        case 'excellent':
            return 'var(--match-excellent)';
        case 'strong':
            return 'var(--match-strong)';
        case 'good':
            return 'var(--match-good)';
        case 'potential':
            return 'var(--match-potential)';
        case 'weak':
            return 'var(--match-weak)';
        default:
            return 'var(--match-none)';
    }
}

/** Factor value (0 to 1) to a bar colour: 0.85+ success, 0.70+ strong, 0.55+ potential, else weak. */
export function factorColor(value: number): string {
    if (value >= 0.85) return 'var(--success)';
    if (value >= 0.7) return 'var(--match-strong)';
    if (value >= 0.55) return 'var(--match-potential)';
    return 'var(--match-weak)';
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

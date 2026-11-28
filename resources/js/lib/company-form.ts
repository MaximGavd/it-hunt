/** Pure helpers for the verification timeline and the live public preview on the Company profile page (spec 022). */

import type { TranslateFn } from '@/lib/i18n';

/** The board's titles for the Company profile page. */
export function companyWording(t: TranslateFn) {
    return {
        identity: t('Identity'),
        contact: t('Contact for candidates'),
        preview: t('Public preview'),
        verification: t('Verification'),
        review: t('Reviewed by an administrator'),
    };
}

export type TimelineState = 'done' | 'current' | 'upcoming' | 'rejected';

export interface TimelineStep {
    id: 'submitted' | 'review' | 'outcome';
    state: TimelineState;
    /** ISO date for the step, only the verified outcome has one (`companies.verified_at`). */
    date: string | null;
    /** What the last step stands for; always `verified` except for a rejected company. */
    outcome?: 'verified' | 'rejected';
}

/**
 * Three steps from `verification_status` and `verified_at`: submitted, reviewed by an
 * administrator, then the outcome. The review step has no stored date, so it never shows one.
 * An unknown status is read as pending.
 */
export function verificationTimeline(status: string | null | undefined, verifiedAt: string | null | undefined): TimelineStep[] {
    if (status === 'verified') {
        return [
            { id: 'submitted', state: 'done', date: null },
            { id: 'review', state: 'done', date: null },
            { id: 'outcome', state: 'done', date: verifiedAt ?? null, outcome: 'verified' },
        ];
    }

    if (status === 'rejected') {
        return [
            { id: 'submitted', state: 'done', date: null },
            { id: 'review', state: 'done', date: null },
            { id: 'outcome', state: 'rejected', date: null, outcome: 'rejected' },
        ];
    }

    return [
        { id: 'submitted', state: 'done', date: null },
        { id: 'review', state: 'current', date: null },
        { id: 'outcome', state: 'upcoming', date: null, outcome: 'verified' },
    ];
}

/** The website as the preview line shows it: no scheme, no leading `www.`, no trailing slash. */
export function companyWebsiteHost(website: string | null): string | null {
    const host = (website ?? '')
        .trim()
        .replace(/^https?:\/\//i, '')
        .replace(/^www\./i, '')
        .replace(/\/+$/, '');

    return host === '' ? null : host;
}

export interface CompanyFormValues {
    name: string;
    description: string;
    size: string;
    website: string;
    mail: string;
    tel: string;
}

export type CompanyPreviewValues = { [K in keyof CompanyFormValues]: string | null };

/** The form values as candidates would see them: trimmed, with empty parts as null. */
export function companyPreview(form: CompanyFormValues): CompanyPreviewValues {
    const clean = (value: string) => (value.trim() === '' ? null : value.trim());

    return {
        name: clean(form.name),
        description: clean(form.description),
        size: clean(form.size),
        website: clean(form.website),
        mail: clean(form.mail),
        tel: clean(form.tel),
    };
}

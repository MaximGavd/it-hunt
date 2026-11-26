/**
 * Static wording of the Log in page (spec 024 phase 6), copied from
 * `docs/design-reference/boards/Login.dc.html`. The brand-panel match card is invented sample
 * data, not a real vacancy; the page labels it for assistive tech. Every visible string goes
 * through `t()` with a literal key so the catalogue check sees it.
 */
import { type TranslateFn } from '@/lib/i18n';

export interface LoginCopy {
    title: string;
    description: string;
    noAccount: string;
    signUp: string;
}

export function loginCopy(t: TranslateFn): LoginCopy {
    return {
        title: t('Log in to your account'),
        description: t('Enter your email and password below to log in'),
        noAccount: t('Don’t have an account?'),
        signUp: t('Sign up'),
    };
}

export interface LoginBrandCopy {
    initials: string;
    jobTitle: string;
    jobMeta: string;
    score: number;
    matchLabel: string;
    matchReasons: string;
    headlineLead: string;
    headlineAccent: string;
    subline: string;
}

export function loginBrandCopy(t: TranslateFn): LoginBrandCopy {
    return {
        initials: 'NS',
        jobTitle: t('Senior Frontend Engineer'),
        jobMeta: t('Nordlane Software · Remote'),
        score: 94,
        matchLabel: t('Excellent match'),
        matchReasons: t('React, TypeScript, English'),
        headlineLead: t('Your next role is'),
        headlineAccent: t('already ranked.'),
        subline: t('Log in to see today’s matches.'),
    };
}

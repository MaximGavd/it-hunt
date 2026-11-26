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

/**
 * Static wording of the Register page (spec 024 phase 7), copied from
 * `docs/design-reference/boards/Register.dc.html`. The board's "I am" role choice was dropped by
 * decision, so only the candidate side of the brand panel is kept.
 */
export interface RegisterCopy {
    title: string;
    description: string;
    hasAccount: string;
    logIn: string;
}

export function registerCopy(t: TranslateFn): RegisterCopy {
    return {
        title: t('Create an account'),
        description: t('Enter your details below to create your account'),
        hasAccount: t('Already have an account?'),
        logIn: t('Log in'),
    };
}

export interface RegisterBrandCopy {
    steps: { number: string; label: string }[];
    headlineLead: string;
    headlineAccent: string;
}

export function registerBrandCopy(t: TranslateFn): RegisterBrandCopy {
    return {
        steps: [
            { number: '01', label: t('Create your account') },
            { number: '02', label: t('Add skills, stack and languages') },
            { number: '03', label: t('Get a ranked feed of IT jobs') },
        ],
        headlineLead: t('Stop scrolling.'),
        headlineAccent: t('Start matching.'),
    };
}

/**
 * Header and footer content (spec 008 phase 1). Every label goes through `t()` with a
 * literal key so the catalogue check sees it; destinations are paths that exist today.
 *
 * "For employers" and "How matching works" have no page of their own yet: employers
 * start at registration and the matching explainer is a home-page section that slice
 * 010 adds under `#how-matching`. Change the paths here when those pages land.
 */
import { type TranslateFn } from '@/lib/i18n';
import { currencyDisplay, languageLabel, type SettingsState } from '@/lib/settings-options';

export interface ShellLink {
    label: string;
    href: string;
}

export interface FooterGroup {
    title: string;
    links: ShellLink[];
}

export function headerNav(t: TranslateFn): ShellLink[] {
    return [
        { label: t('Find jobs'), href: '/jobs' },
        { label: t('For employers'), href: '/register' },
        { label: t('How matching works'), href: '/#how-matching' },
    ];
}

export function footerGroups(t: TranslateFn): FooterGroup[] {
    return [
        {
            title: t('Candidates'),
            links: [
                { label: t('Find jobs'), href: '/jobs' },
                { label: t('Create a profile'), href: '/register' },
                { label: t('Log in'), href: '/login' },
            ],
        },
        {
            title: t('Employers'),
            links: [
                { label: t('For employers'), href: '/register' },
                { label: t('Log in'), href: '/login' },
            ],
        },
        {
            title: 'IT-Hunt', // brand name, never translated (glossary)
            links: [
                { label: t('How matching works'), href: '/#how-matching' },
                { label: t('Home'), href: '/' },
            ],
        },
    ];
}

export interface HeaderAction {
    kind: 'join' | 'profile';
    label: string;
    href: string;
}

/** Join us for a guest, Profile for a signed-in user — exactly one, never both. */
export function headerAction(user: unknown, t: TranslateFn): HeaderAction {
    return user ? { kind: 'profile', label: t('Profile'), href: '/dashboard' } : { kind: 'join', label: t('Join us'), href: '/login' };
}

/** Text on the header Settings chip, e.g. "English · € EUR". Defaults to English and EUR. */
export function settingsChipText(settings: SettingsState | undefined, t: TranslateFn): string {
    return `${languageLabel(settings?.language, t)} · ${currencyDisplay(settings?.currency)}`;
}

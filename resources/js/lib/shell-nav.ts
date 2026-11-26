/**
 * Header and footer content (spec 008 phase 1). Every label goes through `t()` with a
 * literal key so the catalogue check sees it; destinations are paths that exist today.
 *
 * "For employers" and "How matching works" have no page of their own yet: employers
 * start at registration and the matching explainer is a home-page section that slice
 * 010 adds under `#how-matching`. Change the paths here when those pages land.
 */
import { type TranslateFn } from '@/lib/i18n';
import {
    CURRENCIES,
    currencyDisplay,
    currencyLabel,
    DEFAULT_CURRENCY,
    DEFAULT_LANGUAGE,
    languageLabel,
    LANGUAGES,
    type SettingsState,
} from '@/lib/settings-options';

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

export type SidebarIcon = 'dashboard' | 'search' | 'profile' | 'applications' | 'vacancies' | 'company' | 'templates';

export interface SidebarItemDef {
    title: string;
    href: string;
    icon: SidebarIcon;
}

export interface SidebarGroupDef {
    label: string;
    items: SidebarItemDef[];
}

/**
 * Sidebar groups per role (spec 008 phase 2). Candidate: "Job search"; employer: "Hiring";
 * admin sees both, employer first, with Dashboard only once at the top. A missing role is
 * a candidate and any other role an employer, as before the redesign.
 */
export function sidebarGroups(role: string | undefined, t: TranslateFn): SidebarGroupDef[] {
    const dashboard: SidebarItemDef = { title: t('Dashboard'), href: '/dashboard', icon: 'dashboard' };
    const candidate: SidebarGroupDef = {
        label: t('Job search'),
        items: [
            { title: t('Browse jobs'), href: '/jobs', icon: 'search' },
            { title: t('My profile'), href: '/profile', icon: 'profile' },
            { title: t('My applications'), href: '/applications', icon: 'applications' },
        ],
    };
    const employer: SidebarGroupDef = {
        label: t('Hiring'),
        items: [
            { title: t('Vacancies'), href: '/employer/vacancies', icon: 'vacancies' },
            { title: t('Company'), href: '/employer/company', icon: 'company' },
            { title: t('Response templates'), href: '/employer/templates', icon: 'templates' },
        ],
    };

    const effective = role ?? 'candidate';
    const groups = effective === 'candidate' ? [candidate] : effective === 'admin' ? [employer, candidate] : [employer];

    return [{ ...groups[0], items: [dashboard, ...groups[0].items] }, ...groups.slice(1)];
}

/** True when `url` (Inertia page url, may carry a query or hash) is the item's path or nested under it. */
export function isNavActive(href: string, url: string): boolean {
    const path = url.split(/[?#]/)[0];
    return path === href || path.startsWith(`${href}/`);
}

/** Profile-strength percentage for the sidebar card; null (no card) unless a finite number. */
export function profileStrengthPercent(value: unknown): number | null {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return null;
    }
    return Math.round(Math.min(100, Math.max(0, value)));
}

export interface SettingsRow {
    code: string;
    chip: string;
    label: string;
    checked: boolean;
}

/** Rows of the settings popup list for one tab; the active value comes from the shared `settings` prop. */
export function settingsRows(group: 'language' | 'currency', settings: SettingsState | undefined, t: TranslateFn): SettingsRow[] {
    if (group === 'language') {
        const active = settings?.language ?? DEFAULT_LANGUAGE;
        return LANGUAGES.map((l) => ({ code: l.code, chip: l.code.toUpperCase(), label: languageLabel(l.code, t), checked: l.code === active }));
    }
    const active = settings?.currency ?? DEFAULT_CURRENCY;
    return CURRENCIES.map((c) => ({ code: c.code, chip: c.code, label: currencyLabel(c.code, t), checked: c.code === active }));
}

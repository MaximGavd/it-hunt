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
    // Labels follow the SiteFooter board. About, Privacy and Become a sponsor have no page yet,
    // so they point home (hunt/redesign/conflicts.md C9).
    return [
        {
            title: t('Candidates'),
            links: [
                { label: t('Find IT jobs'), href: '/jobs' },
                { label: t('Your profile'), href: '/profile' },
                { label: t('My applications'), href: '/applications' },
            ],
        },
        {
            title: t('Employers'),
            links: [
                { label: t('Post a vacancy'), href: '/employer/vacancies/create' },
                { label: t('AI pipeline'), href: '/employer/vacancies' },
                { label: t('Response templates'), href: '/employer/templates' },
            ],
        },
        {
            title: 'IT-Hunt', // brand name, never translated (glossary)
            links: [
                { label: t('About'), href: '/' },
                { label: t('Privacy'), href: '/' },
                { label: t('Become a sponsor'), href: '/' },
            ],
        },
    ];
}

export function footerTagline(t: TranslateFn): string {
    return t('The IT job platform built for Moldova. AI-matched, fast, and free for candidates.');
}

/** Bottom line of the footer; the year comes from the format helper. */
export function footerLegal(year: string, t: TranslateFn): string {
    return t('© :year IT-Hunt. Made in Chișinău.', { year });
}

/** Up to two initials for the header avatar: first letters of the first and last name. */
export function userInitials(name: string | undefined): string {
    const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
        return '';
    }
    const letters = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
    return letters.map((word) => Array.from(word)[0].toUpperCase()).join('');
}

export interface HeaderAction {
    kind: 'join' | 'profile';
    label: string;
    href: string;
}

/** Join us for a guest, Profile for a signed-in user — exactly one, never both. */
export function headerAction(user: unknown, t: TranslateFn): HeaderAction {
    return user ? { kind: 'profile', label: t('Profile'), href: '/dashboard' } : { kind: 'join', label: t('Join us'), href: '/register' };
}

/** Header Settings chip as board pieces: language code and currency, e.g. ["EN", "€ EUR"]. */
export function settingsChipParts(settings: SettingsState | undefined): [string, string] {
    return [(settings?.language ?? DEFAULT_LANGUAGE).toUpperCase(), currencyDisplay(settings?.currency)];
}

/** Text on the header Settings chip, e.g. "EN · € EUR". Defaults to English and EUR. */
export function settingsChipText(settings: SettingsState | undefined): string {
    return settingsChipParts(settings).join(' · ');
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

/** Language names as the SettingsPopup board shows them: each in its own language, so never translated. */
const NATIVE_LANGUAGE_NAMES: Record<string, string> = { en: 'English', ro: 'Română', ru: 'Русский' };

/** Chip glyph of each currency on the SettingsPopup board (the Moldovan leu reads "L"). */
const CURRENCY_CHIPS: Record<string, string> = { EUR: '€', USD: '$', MDL: 'L' };

/** Rows of the settings popup list for one tab; the active value comes from the shared `settings` prop. */
export function settingsRows(group: 'language' | 'currency', settings: SettingsState | undefined, t: TranslateFn): SettingsRow[] {
    if (group === 'language') {
        const active = settings?.language ?? DEFAULT_LANGUAGE;
        return LANGUAGES.map((l) => ({
            code: l.code,
            chip: l.code.toUpperCase(),
            label: NATIVE_LANGUAGE_NAMES[l.code] ?? languageLabel(l.code, t),
            checked: l.code === active,
        }));
    }
    const active = settings?.currency ?? DEFAULT_CURRENCY;
    return CURRENCIES.map((c) => {
        const chip = CURRENCY_CHIPS[c.code] ?? c.code;
        return { code: c.code, chip, label: `(${chip}) ${currencyLabel(c.code, t)}`, checked: c.code === active };
    });
}

/** Line under the settings list: what the tab changes and that the choice is remembered. */
export function settingsHint(group: 'language' | 'currency', t: TranslateFn): string {
    return group === 'language'
        ? t('Interface and job titles switch instantly. Saved for next time.')
        : t('Salaries convert live at today’s rate. Saved for next time.');
}

/** Line under the user's name in the sidebar: Candidate, HR for employer accounts, Admin. */
export function sidebarRoleLabel(role: string | undefined, t: TranslateFn): string {
    switch (role ?? 'candidate') {
        case 'candidate':
            return t('Candidate');
        case 'admin':
            return t('Admin');
        default:
            return t('HR');
    }
}

/** Sidebar avatar colours: blue for candidates, warm for employer-side accounts (AppSidebar board). */
export function sidebarAvatarTone(role: string | undefined): 'candidate' | 'employer' {
    return (role ?? 'candidate') === 'candidate' ? 'candidate' : 'employer';
}

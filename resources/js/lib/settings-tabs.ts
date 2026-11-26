import { type TranslateFn } from '@/lib/i18n';

export type SettingsTabId = 'profile' | 'password' | 'language';

export interface SettingsTab {
    id: SettingsTabId;
    title: string;
    href: string;
}

/** Anchor of the Language and currency card on the profile page. */
export const LANGUAGE_CARD_ID = 'language';

/**
 * Built from the existing Language and Currency keys: the shared translation catalogue sits at its payload
 * budget (NFR-400), so a new key for this title would break it.
 */
export function languageCurrencyTitle(t: TranslateFn): string {
    return `${t('Language')} & ${t('Currency').toLocaleLowerCase()}`;
}

/** Help texts of the Account board (`Account.dc.html`) that sit under a section title. */
export function settingsCopy(t: TranslateFn) {
    return {
        passwordHelp: t('Use a long, random password to stay secure'),
        languageHelp: t('Applies everywhere, including salaries'),
        deleteHelp: t('Deletes your profile, resume and application history. This can’t be undone.'),
    };
}

/** Field, label and button styling of the Account board; one place so the three settings sections agree. */
export const SETTINGS_FIELD =
    'h-12 rounded-[10px] border-[#262630] bg-field px-4 text-[15px] shadow-none hover:border-[#3a3a46] focus-visible:border-[#262630] focus-visible:ring-2 focus-visible:ring-accent-blue focus-visible:ring-offset-2 focus-visible:ring-offset-background';
export const SETTINGS_LABEL = 'text-sm leading-normal font-medium text-[#c9c9d1]';
export const SETTINGS_BUTTON = 'h-11 rounded-[9px] px-5 text-[15px] font-semibold';
export const SETTINGS_BUTTON_GHOST = `${SETTINGS_BUTTON} border-[#2c2c36] bg-transparent text-foreground shadow-none hover:border-[#45454f] hover:bg-[#1c1c25] hover:text-foreground`;

/**
 * The three tabs of the account settings header. The board draws them as anchors on one page; the app has
 * separate profile and password routes, so the first two link to those and the third to the language card.
 */
export function settingsTabs(t: TranslateFn): SettingsTab[] {
    return [
        { id: 'profile', title: t('Profile'), href: '/settings/profile' },
        { id: 'password', title: t('Password'), href: '/settings/password' },
        { id: 'language', title: languageCurrencyTitle(t), href: `/settings/profile#${LANGUAGE_CARD_ID}` },
    ];
}

/** Active tab from the URL: the route decides, and the language anchor on the profile route selects the third tab. */
export function activeSettingsTab(pathname: string, hash: string): SettingsTabId | null {
    const path = pathname.replace(/\/+$/, '');

    if (path === '/settings/password') return 'password';
    if (path === '/settings/profile') return hash === `#${LANGUAGE_CARD_ID}` ? 'language' : 'profile';

    return null;
}

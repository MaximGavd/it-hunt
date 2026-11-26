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

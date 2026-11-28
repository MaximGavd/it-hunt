/**
 * Language & currency options (header-footer-spec §2.2/§3).
 * Canonical stored values are the codes; labels are display-only.
 * Defaults: English / EUR (spec tokens default-language / default-currency).
 * Display names go through `t()` with literal keys (spec 005, FR-401) so the
 * catalogue check sees every one; `label` stays the English source text.
 */
import { type TranslateFn } from '@/lib/i18n';

export interface LanguageOption {
    code: string;
    label: string;
}

export interface CurrencyOption {
    code: string;
    symbol: string;
    label: string;
}

export const LANGUAGES: LanguageOption[] = [
    { code: 'en', label: 'English' },
    { code: 'ro', label: 'Romanian' },
    { code: 'ru', label: 'Russian' },
];

export const CURRENCIES: CurrencyOption[] = [
    { code: 'EUR', symbol: '€', label: 'Euro' },
    { code: 'USD', symbol: '$', label: 'US Dollar' },
    { code: 'MDL', symbol: 'MDL', label: 'Moldovan Leu' },
];

export const DEFAULT_LANGUAGE = 'en';
export const DEFAULT_CURRENCY = 'EUR';

/** Language name in the active language; unknown codes read as English. */
export function languageLabel(code: string | undefined, t: TranslateFn): string {
    switch (code) {
        case 'ro':
            return t('Romanian');
        case 'ru':
            return t('Russian');
        default:
            return t('English');
    }
}

/** Currency name in the active language; unknown codes read as the default (Euro). */
export function currencyLabel(code: string | undefined, t: TranslateFn): string {
    switch (code) {
        case 'USD':
            return t('US Dollar');
        case 'MDL':
            return t('Moldovan Leu');
        default:
            return t('Euro');
    }
}

/** Footer/compact display, e.g. "€ EUR" (Q9 resolution: symbol + code). */
export function currencyDisplay(code: string | undefined): string {
    const c = CURRENCIES.find((x) => x.code === code) ?? CURRENCIES[0];
    return c.symbol === c.code ? c.code : `${c.symbol} ${c.code}`;
}

export interface SettingsState {
    language: string;
    currency: string;
}

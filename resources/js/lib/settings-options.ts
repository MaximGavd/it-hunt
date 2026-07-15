/**
 * Language & currency options (header-footer-spec §2.2/§3).
 * Canonical stored values are the codes; labels are display-only.
 * Defaults: English / EUR (spec tokens default-language / default-currency).
 */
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

export function languageLabel(code: string | undefined): string {
    return LANGUAGES.find((l) => l.code === code)?.label ?? 'English';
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

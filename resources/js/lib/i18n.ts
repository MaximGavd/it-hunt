import { usePage } from '@inertiajs/react';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';

/**
 * Interface localization (spec 005, contracts/ui-localization.md).
 *
 * The server shares only the active language's catalogue as the `translations`
 * prop, keyed by the English source text, plus the active `locale`. Every
 * interface string goes through `t()`, which falls back to the English key and
 * never shows a raw placeholder token (FR-404).
 */

export type Translations = Record<string, string>;

export type Replacements = Record<string, string | number>;

export type TranslateFn = (key: string, replacements?: Replacements) => string;

type I18nPage = {
    locale?: string;
    translations?: Translations;
};

const PLACEHOLDER = /:([A-Za-z_][A-Za-z0-9_]*)/g;

const hasOwn = (object: object, key: string): boolean => Object.prototype.hasOwnProperty.call(object, key);

const upperFirst = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

/** Laravel semantics: `:name` as given, `:Name` capitalised, `:NAME` upper-cased. */
function replacementFor(name: string, replacements: Replacements): string | undefined {
    if (hasOwn(replacements, name)) {
        return String(replacements[name]);
    }

    const lower = name.toLowerCase();
    if (!hasOwn(replacements, lower)) {
        return undefined;
    }

    const value = String(replacements[lower]);
    if (name === lower.toUpperCase()) {
        return value.toUpperCase();
    }

    return name === upperFirst(lower) ? upperFirst(value) : undefined;
}

/**
 * Look up `key` in the active catalogue and interpolate `:name` placeholders.
 *
 * - Missing or empty entry → the key itself (English source text).
 * - A placeholder without a replacement renders as an empty string and is
 *   logged in development, so a token never reaches the user.
 */
export function translate(translations: Translations | undefined, key: string, replacements: Replacements = {}): string {
    const entry = translations && hasOwn(translations, key) ? translations[key] : undefined;
    const template = typeof entry === 'string' && entry !== '' ? entry : key;

    return template.replace(PLACEHOLDER, (_token, name: string) => {
        const value = replacementFor(name, replacements);

        if (value === undefined) {
            if (import.meta.env.DEV) {
                console.warn(`[i18n] Missing replacement for ":${name}" in "${key}".`);
            }

            return '';
        }

        return value;
    });
}

/**
 * `t()` bound to the current page's catalogue; re-renders with the new
 * language when the settings round-trip returns new `locale`/`translations`.
 */
export function useT(): { t: TranslateFn; locale: string } {
    const { locale, translations } = usePage<I18nPage>().props;

    const t = useCallback<TranslateFn>((key, replacements) => translate(translations, key, replacements), [translations]);

    return useMemo(() => ({ t, locale: locale ?? 'en' }), [t, locale]);
}

/** The interface languages the settings control accepts (SettingsController::LANGUAGES). */
const INTL_LOCALES: Record<string, string> = { en: 'en', ro: 'ro', ru: 'ru' };

/** BCP 47 tag for `Intl` and `<html lang>`; anything unsupported is English. */
export function intlLocale(locale: string | undefined): string {
    return (locale !== undefined && hasOwn(INTL_LOCALES, locale) ? INTL_LOCALES[locale] : undefined) ?? 'en';
}

export type Formatter = {
    number: (value: number, options?: Intl.NumberFormatOptions) => string;
    date: (value: Date | string | number, options?: Intl.DateTimeFormatOptions) => string;
};

/**
 * Numbers and dates rendered as interface text, in the active language
 * (FR-403). An unparseable date renders as an empty string, never "Invalid Date".
 */
export function createFormatter(locale: string | undefined): Formatter {
    const tag = intlLocale(locale);

    return {
        number: (value, options) => new Intl.NumberFormat(tag, options).format(value),
        date: (value, options) => {
            const date = value instanceof Date ? value : new Date(value);

            return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(tag, options).format(date);
        },
    };
}

/** `createFormatter()` for the current page's `locale`, rebuilt only when it changes. */
export function useFormat(): Formatter {
    const { locale } = useT();

    return useMemo(() => createFormatter(locale), [locale]);
}

/** Point the document language at the active language (FR-403). */
export function applyDocumentLang(root: { lang: string }, locale: string | undefined): void {
    const tag = intlLocale(locale);

    if (root.lang !== tag) {
        root.lang = tag;
    }
}

/**
 * Keeps `<html lang>` equal to the active language after a live switch; the
 * server render already sets it from `app()->getLocale()`. Called by the
 * shared layouts (AppShell, AuthSimpleLayout) so every page is covered.
 */
export function useDocumentLocale(): void {
    const { locale } = useT();

    useLayoutEffect(() => {
        applyDocumentLang(document.documentElement, locale);
    }, [locale]);
}

/** The part of an Inertia `useForm()` result that holds server messages. */
export type ErrorClearingForm = { clearErrors: () => void };

/**
 * Remembers the language a form's errors were produced in and clears them as
 * soon as the active language changes: the switch's response carries no
 * errors, and `useForm()` keeps its own copy, so a message would otherwise stay
 * in the previous language (FR-405, SC-400). The language the tracker starts
 * with only records the baseline.
 */
export function createLocaleErrorReset(initialLocale: string): (locale: string, form: ErrorClearingForm) => boolean {
    let producedIn = initialLocale;

    return (locale, form) => {
        if (locale === producedIn) {
            return false;
        }

        producedIn = locale;
        form.clearErrors();

        return true;
    };
}

/**
 * Drops a `useForm()` form's server errors when the language changes, before
 * the new language is painted. Typed input is untouched; the next submit
 * returns the messages in the active language.
 */
export function useResetErrorsOnLocaleChange(form: ErrorClearingForm): void {
    const { locale } = useT();
    const { clearErrors } = form;
    const [resetOnChange] = useState(() => createLocaleErrorReset(locale));

    useLayoutEffect(() => {
        resetOnChange(locale, { clearErrors });
    }, [resetOnChange, locale, clearErrors]);
}

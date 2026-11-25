import { type TranslateFn } from '@/lib/i18n';
import { languageLabel } from '@/lib/settings-options';

/**
 * Display rules for machine-translated vacancy content (spec 005,
 * contracts/content-translation.md): what a field shows, given the cached hit
 * the page rendered with and the deferred `contentTranslations` payload.
 */

export type TranslationStatus = 'translated' | 'same_language' | 'unavailable';

export interface TranslatedField {
    status: TranslationStatus;
    text: string | null;
    source_locale: string | null;
}

/** The deferred prop: items keyed `<type>:<id>:<field>`, produced for one language. */
export interface ContentTranslations {
    locale: string;
    items: Record<string, TranslatedField | undefined>;
}

export type FieldView =
    /** The original, unlabeled: not translated (yet), or already in the active language. */
    | { kind: 'original'; pending: boolean }
    | { kind: 'translated'; text: string; sourceLocale: string; late: boolean }
    /** A configured provider failed, timed out, hit a limit or gave an unusable answer: the original plus a short note (FR-425). */
    | { kind: 'unavailable' };

function viewOf(field: TranslatedField, late: boolean): FieldView {
    if (field.status === 'translated' && typeof field.text === 'string' && field.text !== '') {
        return { kind: 'translated', text: field.text, sourceLocale: field.source_locale ?? '', late };
    }

    return field.status === 'unavailable' ? { kind: 'unavailable' } : { kind: 'original', pending: false };
}

/**
 * Resolve one field.
 *
 * 1. A cached hit that came with the page wins (rendered at first paint).
 * 2. Otherwise the deferred item, but only when its `locale` is the active one:
 *    a payload produced for a language the visitor already left is discarded
 *    (rapid toggling, FR-422).
 * 3. Otherwise the original, `pending` only while a deferred payload was
 *    announced (`awaiting`) and has not arrived. With no provider configured the
 *    server announces none: the original shows quietly and nothing is reserved.
 *    If the follow-up request finished without delivering the prop (`settled`),
 *    nothing more is coming: the original shows quietly, not pending.
 */
export function resolveField(params: {
    key: string;
    hit: TranslatedField | null | undefined;
    deferred: ContentTranslations | null | undefined;
    locale: string;
    /** The page announced a deferred `contentTranslations` prop (Inertia `deferredProps`). */
    awaiting: boolean;
    /** The follow-up request for `contentTranslations` has finished (see settledAfter()). */
    settled?: boolean;
}): FieldView {
    const { key, hit, deferred, locale, awaiting, settled = false } = params;

    if (hit) {
        return viewOf(hit, false);
    }

    if (deferred && deferred.locale === locale) {
        const item = deferred.items?.[key];

        return item ? viewOf(item, true) : { kind: 'original', pending: false };
    }

    return { kind: 'original', pending: awaiting && !deferred && !settled };
}

/** The Inertia visit events that decide whether the deferred follow-up is over. */
export type VisitEvent = { type: 'start' | 'finish'; only: readonly string[]; cancelled?: boolean; interrupted?: boolean };

/**
 * Whether the deferred `contentTranslations` follow-up has run its course.
 *
 * Inertia keeps naming the prop in `deferredProps` after the partial reload, so
 * a response that leaves it out (or null) is indistinguishable from "not yet
 * arrived" by props alone. A full visit starts a new page and re-arms the wait;
 * a partial reload of the prop that ends, however it ends and unless it was
 * cancelled or superseded, releases it.
 */
export function settledAfter(settled: boolean, event: VisitEvent): boolean {
    if (event.type === 'start') {
        return event.only.length === 0 ? false : settled;
    }

    if (event.only.includes('contentTranslations') && !event.cancelled && !event.interrupted) {
        return true;
    }

    return settled;
}

/**
 * Name of the detected source language, in the active language. The three
 * interface languages come from the catalogue; any other code the provider
 * detected falls back to the browser's own language names, then to the code.
 */
export function sourceLanguageName(code: string, locale: string, t: TranslateFn): string {
    if (code === 'en' || code === 'ro' || code === 'ru') {
        return languageLabel(code, t);
    }

    try {
        return new Intl.DisplayNames([locale], { type: 'language' }).of(code) ?? code;
    } catch {
        return code;
    }
}

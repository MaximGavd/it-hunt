import { router } from '@inertiajs/react';

/**
 * Keeps pages restored from browser history in the active language (spec 005
 * FR-400, FR-403).
 *
 * A live switch updates only the current history entry, so Back/Forward would
 * otherwise restore an earlier page with its stored `locale`, `translations`
 * and `settings`. The active language is whatever the server last said: the
 * initial page, then every successful response. A navigation that lands on a
 * page in another language is a history restore of stale props, and is
 * reloaded in place (scroll and state preserved) so every server-localized
 * prop is current again.
 */

/** The two router hooks this needs, reduced to the page's `locale` prop. */
export type LocaleSyncRouter = {
    on(type: 'success' | 'navigate', callback: (locale: string | undefined) => void): VoidFunction;
    reload(): void;
};

const localeOf = (props: object): string | undefined => {
    const locale: unknown = (props as { locale?: unknown }).locale;

    return typeof locale === 'string' ? locale : undefined;
};

const inertiaRouter: LocaleSyncRouter = {
    on: (type, callback) =>
        type === 'success'
            ? router.on('success', (event) => callback(localeOf(event.detail.page.props)))
            : router.on('navigate', (event) => callback(localeOf(event.detail.page.props))),
    reload: () => router.reload(),
};

export function installLocaleSync(
    initialLocale: string | undefined,
    inertia: LocaleSyncRouter = inertiaRouter,
    defer: (callback: () => void) => void = (callback) => window.setTimeout(callback, 0),
): VoidFunction {
    let activeLocale = initialLocale;

    const stopSuccess = inertia.on('success', (locale) => {
        activeLocale = locale ?? activeLocale;
    });

    const stopNavigate = inertia.on('navigate', (shown) => {
        // Inertia fires `navigate` for a server visit before its `success`,
        // so compare once that response has been recorded.
        defer(() => {
            if (shown !== undefined && activeLocale !== undefined && shown !== activeLocale) {
                inertia.reload();
            }
        });
    });

    return () => {
        stopSuccess();
        stopNavigate();
    };
}

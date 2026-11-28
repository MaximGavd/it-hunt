import { installLocaleSync, type LocaleSyncRouter } from '@/lib/locale-sync';
import { describe, expect, it } from 'vitest';

type Listener = (locale: string | undefined) => void;

/** A stand-in for the Inertia router: fires events by hand, counts reloads, runs deferred checks on demand. */
function fakeRouter() {
    const listeners: Record<'success' | 'navigate', Listener[]> = { success: [], navigate: [] };
    const deferred: Array<() => void> = [];
    let reloads = 0;

    const router: LocaleSyncRouter = {
        on(type, callback) {
            listeners[type].push(callback);

            return () => {
                listeners[type] = listeners[type].filter((listener) => listener !== callback);
            };
        },
        reload() {
            reloads++;
        },
    };

    return {
        router,
        defer: (callback: () => void) => deferred.push(callback),
        fire: (type: 'success' | 'navigate', locale: string | undefined) => listeners[type].forEach((listener) => listener(locale)),
        flush: () => deferred.splice(0).forEach((callback) => callback()),
        reloads: () => reloads,
    };
}

describe('installLocaleSync() — history restores follow the active language (FR-400, FR-403)', () => {
    it('reloads a page restored from history in the language that was active before a switch', () => {
        const fake = fakeRouter();
        installLocaleSync('en', fake.router, fake.defer);

        // Live switch on the current page: same-URL response, no navigate.
        fake.fire('success', 'ru');

        // Browser Back restores the earlier entry with its stored English props.
        fake.fire('navigate', 'en');
        fake.flush();

        expect(fake.reloads()).toBe(1);
    });

    it('reloads a back-forward page load whose restored props differ from the server render', () => {
        const fake = fakeRouter();
        installLocaleSync('ro', fake.router, fake.defer);

        fake.fire('navigate', 'en');
        fake.flush();

        expect(fake.reloads()).toBe(1);
    });

    it('does not reload an ordinary visit, even though navigate fires before success', () => {
        const fake = fakeRouter();
        installLocaleSync('en', fake.router, fake.defer);

        fake.fire('navigate', 'en');
        fake.fire('success', 'en');
        fake.flush();

        expect(fake.reloads()).toBe(0);
    });

    it('does not reload a visit whose response carries a language changed elsewhere', () => {
        const fake = fakeRouter();
        installLocaleSync('en', fake.router, fake.defer);

        // Another tab switched to Romanian; this tab's next visit returns ro.
        fake.fire('navigate', 'ro');
        fake.fire('success', 'ro');
        fake.flush();

        expect(fake.reloads()).toBe(0);
    });

    it('does not reload a restored page already in the active language', () => {
        const fake = fakeRouter();
        installLocaleSync('en', fake.router, fake.defer);

        fake.fire('success', 'ro');
        fake.fire('navigate', 'ro');
        fake.flush();

        expect(fake.reloads()).toBe(0);
    });

    it('ignores pages without a locale prop', () => {
        const fake = fakeRouter();
        installLocaleSync(undefined, fake.router, fake.defer);

        fake.fire('navigate', 'en');
        fake.flush();

        expect(fake.reloads()).toBe(0);
    });

    it('stops listening once uninstalled', () => {
        const fake = fakeRouter();
        const uninstall = installLocaleSync('en', fake.router, fake.defer);

        uninstall();
        fake.fire('navigate', 'ru');
        fake.flush();

        expect(fake.reloads()).toBe(0);
    });
});

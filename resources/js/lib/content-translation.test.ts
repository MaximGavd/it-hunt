import { resolveField, settledAfter, sourceLanguageName, type ContentTranslations, type TranslatedField } from '@/lib/content-translation';
import { describe, expect, it } from 'vitest';

const KEY = 'vacancy:42:title';

const translated: TranslatedField = { status: 'translated', text: 'Senior React Developer', source_locale: 'ro' };

const deferred = (locale: string, item?: TranslatedField): ContentTranslations => ({ locale, items: item ? { [KEY]: item } : {} });

describe('resolveField', () => {
    it('renders a cached hit at first paint, not announced as late', () => {
        expect(resolveField({ key: KEY, hit: translated, deferred: undefined, locale: 'en', awaiting: true })).toEqual({
            kind: 'translated',
            text: 'Senior React Developer',
            sourceLocale: 'ro',
            late: false,
        });
    });

    it('shows the original unlabeled for a same-language hit', () => {
        const hit: TranslatedField = { status: 'same_language', text: null, source_locale: 'en' };

        expect(resolveField({ key: KEY, hit, deferred: undefined, locale: 'en', awaiting: true })).toEqual({ kind: 'original', pending: false });
    });

    it('keeps the original, pending, until the deferred payload arrives', () => {
        expect(resolveField({ key: KEY, hit: null, deferred: undefined, locale: 'en', awaiting: true })).toEqual({ kind: 'original', pending: true });
    });

    it('shows the original quietly, reserving nothing, when no deferred payload was announced', () => {
        expect(resolveField({ key: KEY, hit: null, deferred: undefined, locale: 'en', awaiting: false })).toEqual({
            kind: 'original',
            pending: false,
        });
    });

    it('still serves a cached hit when nothing was announced', () => {
        expect(resolveField({ key: KEY, hit: translated, deferred: undefined, locale: 'en', awaiting: false })).toMatchObject({
            kind: 'translated',
            late: false,
        });
    });

    it('uses the deferred translation for the active language and flags it as late', () => {
        expect(resolveField({ key: KEY, hit: null, deferred: deferred('en', translated), locale: 'en', awaiting: true })).toEqual({
            kind: 'translated',
            text: 'Senior React Developer',
            sourceLocale: 'ro',
            late: true,
        });
    });

    it('discards a deferred payload produced for another language', () => {
        expect(resolveField({ key: KEY, hit: null, deferred: deferred('ru', translated), locale: 'en', awaiting: true })).toEqual({
            kind: 'original',
            pending: false,
        });
    });

    it('turns an unavailable item into the note state', () => {
        const item: TranslatedField = { status: 'unavailable', text: null, source_locale: null };

        expect(resolveField({ key: KEY, hit: null, deferred: deferred('en', item), locale: 'en', awaiting: true })).toEqual({ kind: 'unavailable' });
    });

    it('treats a deferred same-language item and a missing item as the plain original', () => {
        const same: TranslatedField = { status: 'same_language', text: null, source_locale: 'en' };

        expect(resolveField({ key: KEY, hit: null, deferred: deferred('en', same), locale: 'en', awaiting: true })).toEqual({
            kind: 'original',
            pending: false,
        });
        expect(resolveField({ key: KEY, hit: null, deferred: deferred('en'), locale: 'en', awaiting: true })).toEqual({
            kind: 'original',
            pending: false,
        });
    });

    it('never shows a translated status without text', () => {
        const broken: TranslatedField = { status: 'translated', text: null, source_locale: 'ro' };

        expect(resolveField({ key: KEY, hit: broken, deferred: undefined, locale: 'en', awaiting: true })).toEqual({
            kind: 'original',
            pending: false,
        });
    });

    it('prefers the page hit over a deferred payload', () => {
        const other: TranslatedField = { status: 'translated', text: 'Other', source_locale: 'ro' };

        expect(resolveField({ key: KEY, hit: translated, deferred: deferred('en', other), locale: 'en', awaiting: true })).toMatchObject({
            text: 'Senior React Developer',
            late: false,
        });
    });
});

describe('sourceLanguageName', () => {
    const t = (key: string) => ({ Romanian: 'rumyn', Russian: 'russkiy', English: 'angliyskiy' })[key] ?? key;

    it('names the interface languages through the catalogue', () => {
        expect(sourceLanguageName('ro', 'en', t)).toBe('rumyn');
        expect(sourceLanguageName('ru', 'en', t)).toBe('russkiy');
        expect(sourceLanguageName('en', 'ru', t)).toBe('angliyskiy');
    });

    it('names other detected languages with Intl and falls back to the code', () => {
        expect(sourceLanguageName('de', 'en', t)).toBe('German');
        expect(sourceLanguageName('not a code!', 'en', t)).toBe('not a code!');
    });
});

describe('a follow-up that delivers nothing', () => {
    it('stops being pending once the follow-up settled without the prop', () => {
        expect(resolveField({ key: KEY, hit: null, deferred: undefined, locale: 'en', awaiting: true, settled: true })).toEqual({
            kind: 'original',
            pending: false,
        });
        expect(resolveField({ key: KEY, hit: null, deferred: null, locale: 'en', awaiting: true, settled: true })).toEqual({
            kind: 'original',
            pending: false,
        });
    });

    it('stays pending while the follow-up is in flight', () => {
        expect(resolveField({ key: KEY, hit: null, deferred: undefined, locale: 'en', awaiting: true, settled: false })).toEqual({
            kind: 'original',
            pending: true,
        });
    });

    it('still prefers a delivered payload over the settled flag', () => {
        expect(
            resolveField({ key: KEY, hit: null, deferred: deferred('en', translated), locale: 'en', awaiting: true, settled: true }),
        ).toMatchObject({
            kind: 'translated',
            late: true,
        });
    });
});

describe('settledAfter', () => {
    const finish = (only: string[], extra: { cancelled?: boolean; interrupted?: boolean } = {}) => ({ type: 'finish' as const, only, ...extra });

    it('settles when the contentTranslations reload finishes', () => {
        expect(settledAfter(false, finish(['contentTranslations']))).toBe(true);
    });

    it('does not settle for a cancelled or superseded follow-up', () => {
        expect(settledAfter(false, finish(['contentTranslations'], { cancelled: true }))).toBe(false);
        expect(settledAfter(false, finish(['contentTranslations'], { interrupted: true }))).toBe(false);
    });

    it('ignores reloads of other props and full visits finishing', () => {
        expect(settledAfter(false, finish(['settings']))).toBe(false);
        expect(settledAfter(false, finish([]))).toBe(false);
    });

    it('re-arms the wait when a full visit starts, but not for a partial reload', () => {
        expect(settledAfter(true, { type: 'start', only: [] })).toBe(false);
        expect(settledAfter(true, { type: 'start', only: ['settings'] })).toBe(true);
        expect(settledAfter(false, { type: 'start', only: ['contentTranslations'] })).toBe(false);
    });
});

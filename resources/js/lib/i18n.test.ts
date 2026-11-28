import { applyDocumentLang, createFormatter, createLocaleErrorReset, intlLocale, translate, type Translations } from '@/lib/i18n';
import { afterEach, describe, expect, it, vi } from 'vitest';

const ro: Translations = {
    'Find a job': 'Găsește un job',
    ':count vacancies': ':count posturi vacante',
    'Hello :name, you have :count offers': 'Salut :name, ai :count oferte',
    'Empty entry': '',
};

afterEach(() => {
    vi.restoreAllMocks();
});

describe('translate() lookup and English fallback (FR-404)', () => {
    it('returns the active-language entry when present', () => {
        expect(translate(ro, 'Find a job')).toBe('Găsește un job');
    });

    it('falls back to the English key when the entry is missing', () => {
        expect(translate(ro, 'Apply now')).toBe('Apply now');
        expect(translate({}, 'Apply now')).toBe('Apply now');
        expect(translate(undefined, 'Apply now')).toBe('Apply now');
    });

    it('never returns an empty label: an empty entry falls back to English', () => {
        expect(translate(ro, 'Empty entry')).toBe('Empty entry');
    });

    it('does not resolve inherited object properties as entries', () => {
        expect(translate(ro, 'constructor')).toBe('constructor');
        expect(translate(ro, 'toString')).toBe('toString');
    });
});

describe('translate() :name interpolation (FR-404)', () => {
    it('replaces placeholders in a translated entry', () => {
        expect(translate(ro, ':count vacancies', { count: 12 })).toBe('12 posturi vacante');
        expect(translate(ro, 'Hello :name, you have :count offers', { name: 'Ana', count: 3 })).toBe('Salut Ana, ai 3 oferte');
    });

    it('replaces placeholders in the English fallback too', () => {
        expect(translate(ro, ':count jobs saved', { count: 0 })).toBe('0 jobs saved');
    });

    it('does not confuse a placeholder with a longer one sharing its prefix', () => {
        expect(translate({}, ':count of :counter', { count: 1, counter: 9 })).toBe('1 of 9');
    });

    it('supports Laravel capitalised placeholder variants', () => {
        expect(translate({}, ':Name and :NAME', { name: 'ana' })).toBe('Ana and ANA');
    });

    it('leaves colons that are not placeholders alone', () => {
        expect(translate({}, 'Time: 10:30, see https://it-hunt.md')).toBe('Time: 10:30, see https://it-hunt.md');
    });
});

describe('translate() unreplaced placeholders (FR-404, SC-401)', () => {
    it('renders a placeholder without a replacement as empty, never as the raw token', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        const result = translate(ro, ':count vacancies');

        expect(result).toBe(' posturi vacante');
        expect(result).not.toContain(':count');
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0].join(' ')).toContain(':count');
    });

    it('blanks only the missing placeholder and keeps the provided ones', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});

        expect(translate(ro, 'Hello :name, you have :count offers', { name: 'Ion' })).toBe('Salut Ion, ai  oferte');
    });
});

describe('intlLocale() maps the active language to an Intl tag (FR-403)', () => {
    it('passes the three supported languages through', () => {
        expect(intlLocale('en')).toBe('en');
        expect(intlLocale('ro')).toBe('ro');
        expect(intlLocale('ru')).toBe('ru');
    });

    it('falls back to English for anything else', () => {
        expect(intlLocale(undefined)).toBe('en');
        expect(intlLocale('')).toBe('en');
        expect(intlLocale('de')).toBe('en');
    });
});

describe('createFormatter() formats numbers and dates for the active language (FR-403)', () => {
    const date = new Date(Date.UTC(2026, 10, 16));

    it('groups and separates numbers per language', () => {
        expect(createFormatter('en').number(12345.5)).toBe('12,345.5');
        expect(createFormatter('ro').number(12345.5)).toBe('12.345,5');
        expect(createFormatter('ru').number(12345.5)).toBe('12\u00a0345,5');
    });

    it('writes long dates in the active language', () => {
        const options = { dateStyle: 'long', timeZone: 'UTC' } as const;

        expect(createFormatter('en').date(date, options)).toBe('November 16, 2026');
        expect(createFormatter('ro').date(date, options)).toBe('16 noiembrie 2026');
        expect(createFormatter('ru').date(date, options)).toBe('16 ноября 2026 г.');
    });

    it('accepts ISO strings and timestamps from props', () => {
        const options = { dateStyle: 'long', timeZone: 'UTC' } as const;

        expect(createFormatter('ro').date('2026-11-16T00:00:00Z', options)).toBe('16 noiembrie 2026');
        expect(createFormatter('ro').date(date.getTime(), options)).toBe('16 noiembrie 2026');
    });

    it('renders an unparseable date as an empty string, never "Invalid Date"', () => {
        expect(createFormatter('ro').date('not a date')).toBe('');
    });

    it('treats an unsupported language as English', () => {
        expect(createFormatter('xx').number(1000)).toBe('1,000');
    });
});

describe('applyDocumentLang() keeps <html lang> equal to the active language (FR-403)', () => {
    it('sets the attribute to the Intl tag of the active language', () => {
        const root = { lang: 'en' };

        applyDocumentLang(root, 'ro');
        expect(root.lang).toBe('ro');

        applyDocumentLang(root, 'ru');
        expect(root.lang).toBe('ru');

        applyDocumentLang(root, 'de');
        expect(root.lang).toBe('en');
    });
});

/** A stand-in for an Inertia `useForm()` result: server errors plus `clearErrors()`. */
function fakeForm(errors: Record<string, string> = {}) {
    const form = {
        errors,
        data: { email: 'typed@example.test', password: 'typed-password' },
        clears: 0,
        clearErrors() {
            form.clears++;
            form.errors = {};
        },
    };

    return form;
}

describe('createLocaleErrorReset() drops server messages left in the previous language (FR-405, SC-400)', () => {
    it('keeps errors while the language stays the same, including the first render', () => {
        const form = fakeForm({ email: 'These credentials do not match our records.' });
        const reset = createLocaleErrorReset('en');

        expect(reset('en', form)).toBe(false);
        expect(reset('en', form)).toBe(false);
        expect(form.clears).toBe(0);
        expect(form.errors).toEqual({ email: 'These credentials do not match our records.' });
    });

    it('clears errors once per switch, en -> ro -> ru -> en, and leaves typed input alone', () => {
        const form = fakeForm({ email: 'These credentials do not match our records.' });
        const reset = createLocaleErrorReset('en');

        expect(reset('ro', form)).toBe(true);
        expect(form.errors).toEqual({});
        expect(form.clears).toBe(1);

        // A re-render in the same language does not clear again.
        expect(reset('ro', form)).toBe(false);
        expect(form.clears).toBe(1);

        expect(reset('ru', form)).toBe(true);
        expect(reset('en', form)).toBe(true);
        expect(form.clears).toBe(3);
        expect(form.data).toEqual({ email: 'typed@example.test', password: 'typed-password' });
    });

    it('keeps an error produced in the new language until the next switch', () => {
        const form = fakeForm({ email: 'These credentials do not match our records.' });
        const reset = createLocaleErrorReset('en');

        reset('ro', form);
        form.errors = { email: 'Datele de autentificare nu corespund.' };

        expect(reset('ro', form)).toBe(false);
        expect(form.errors).toEqual({ email: 'Datele de autentificare nu corespund.' });

        expect(reset('ru', form)).toBe(true);
        expect(form.errors).toEqual({});
    });
});

import { createFormatter } from '@/lib/i18n';
import { convertRange, currencyLabel, formatSalaryRangeLabel, roundDisplay, roundRange } from '@/lib/salary-format';
import { describe, expect, it } from 'vitest';

describe('salary-format', () => {
    describe('roundDisplay', () => {
        it.each([
            { input: 2320, expected: 2300 },
            { input: 2340, expected: 2350 },
            { input: 2325, expected: 2325 },
            { input: 2350, expected: 2350 },
            { input: 2370, expected: 2350 },
            { input: 2380, expected: 2400 },
        ])('SC-302: $input → $expected', ({ input, expected }) => {
            expect(roundDisplay(input)).toBe(expected);
        });

        it.each([1000, 1025, 1050, 1075, 2325])('keeps %i unchanged because it is divisible by 25', (value) => {
            expect(roundDisplay(value)).toBe(value);
        });
    });

    describe('roundRange', () => {
        it('rounds min and max independently and preserves order', () => {
            const result = roundRange(2312, 2470);

            expect(result).toEqual({ min: 2300, max: 2450, single: false });
            expect(result.min).toBeLessThanOrEqual(result.max);
        });

        it('collapses equal rounded bounds to a single amount', () => {
            const collapsed = roundRange(2312, 2318);

            expect(collapsed).toEqual({ min: 2300, max: 2300, single: true });
        });

        it('does not collapse a range whose rounded bounds differ', () => {
            expect(roundRange(2310, 2340)).toEqual({ min: 2300, max: 2350, single: false });
        });

        it('never lets rounded min exceed rounded max', () => {
            const result = roundRange(2349, 2351);

            expect(result.min).toBeLessThanOrEqual(result.max);
            expect(result).toEqual({ min: 2350, max: 2350, single: true });
        });
    });

    describe('converted ranges', () => {
        it('keeps rounded min ≤ rounded max after conversion', () => {
            const cases = [
                convertRange(40000, 45000, 0.0578),
                convertRange(2312, 2470, 1),
                convertRange(2349, 2351, 1),
                convertRange(1000, 1000, 0.93),
            ];

            for (const result of cases) {
                expect(result.min).toBeLessThanOrEqual(result.max);
            }
        });

        it('renders identical rounded bounds as a single amount', () => {
            const range = convertRange(2312, 2318, 1);

            expect(range.single).toBe(true);
            expect(formatSalaryRangeLabel(range.min, range.max, 'EUR')).toBe('2300 EUR');
        });
    });

    describe('formatSalaryRangeLabel presentation in the active language (spec 005 FR-403)', () => {
        const NBSP = '\u00a0';

        it.each([
            { locale: 'en', range: '2,000 – 3,200 EUR', single: '2,300 EUR', open: '45,000 MDL' },
            { locale: 'ro', range: '2.000 – 3.200 EUR', single: '2.300 EUR', open: '45.000 MDL' },
            { locale: 'ru', range: `2${NBSP}000 – 3${NBSP}200 EUR`, single: `2${NBSP}300 EUR`, open: `45${NBSP}000 MDL` },
        ])('$locale groups the digits of each rounded amount', ({ locale, range, single, open }) => {
            const number = createFormatter(locale).number;

            expect(formatSalaryRangeLabel(2000, 3200, 'EUR', number)).toBe(range);
            expect(formatSalaryRangeLabel(2300, 2300, 'EUR', number)).toBe(single);
            expect(formatSalaryRangeLabel(45000, null, 'MDL', number)).toBe(open);
            expect(formatSalaryRangeLabel(null, 45000, 'MDL', number)).toBe(open);
        });

        it('formats only the presentation: the collapsed 25/50 bounds are unchanged', () => {
            const range = convertRange(2312, 2318, 1);

            expect(formatSalaryRangeLabel(range.min, range.max, 'EUR', createFormatter('ro').number)).toBe('2.300 EUR');
        });

        it('keeps the plain digits when no formatter is given', () => {
            expect(formatSalaryRangeLabel(2000, 3200, 'EUR')).toBe('2000 – 3200 EUR');
            expect(formatSalaryRangeLabel(null, null, 'EUR', createFormatter('ru').number)).toBeNull();
        });
    });

    describe('currencyLabel', () => {
        it('writes the symbol before the code, as the Vacancy board does', () => {
            expect(currencyLabel('EUR')).toBe('€ EUR');
            expect(currencyLabel('usd')).toBe('$ USD');
        });

        it('falls back to the bare code when the currency is unknown or empty', () => {
            expect(currencyLabel('XXX-')).toBe('XXX-');
            expect(currencyLabel('')).toBe('');
        });
    });
});

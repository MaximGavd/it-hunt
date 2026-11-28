import { createFormatter } from '@/lib/i18n';
import { computeDisplaySalary, type ExchangeRatesMap, type SalaryOriginal } from '@/lib/use-display-salary';
import { describe, expect, it } from 'vitest';

const asOf = '2026-10-18T00:00:00Z';

function snapshot(pairs: Record<string, number>): ExchangeRatesMap {
    const rates: ExchangeRatesMap = {};

    for (const [key, rate] of Object.entries(pairs)) {
        rates[key] = { rate, as_of: asOf, source: 'test' };
    }

    return rates;
}

const mdlRange: SalaryOriginal = { min: 40000, max: 45000, currency: 'MDL' };
const eurRange: SalaryOriginal = { min: 2500, max: 3000, currency: 'EUR' };

describe('computeDisplaySalary conversion_unavailable (SC-306, FR-323)', () => {
    it('shows original salary only when the pair is missing from the snapshot', () => {
        const result = computeDisplaySalary(mdlRange, 'USD', snapshot({ EUR_USD: 1.08 }));

        expect(result.conversionUnavailable).toBe(true);
        expect(result.min).toBe(40000);
        expect(result.max).toBe(45000);
        expect(result.displayCurrency).toBe('USD');
        expect(result.label).toBe('40000 – 45000 MDL');
        expect(result.label).not.toMatch(/USD/);
        // Must not reuse the leftover EUR_USD rate (40_000 × 1.08 → 43_200).
        expect(result.min).not.toBe(43200);
        expect(result.max).not.toBe(48600);
    });

    it('does not invent a converted figure when the snapshot is empty or absent', () => {
        for (const rates of [undefined, snapshot({})] as const) {
            const result = computeDisplaySalary(mdlRange, 'EUR', rates);

            expect(result.conversionUnavailable).toBe(true);
            expect(result.min).toBe(40000);
            expect(result.max).toBe(45000);
            expect(result.label).toBe('40000 – 45000 MDL');
            expect(result.label).not.toMatch(/EUR/);
        }
    });

    it('treats a zero or negative stored rate as no usable rate', () => {
        for (const rate of [0, -0.05]) {
            const result = computeDisplaySalary(mdlRange, 'USD', snapshot({ MDL_USD: rate }));

            expect(result.conversionUnavailable).toBe(true);
            expect(result.min).toBe(40000);
            expect(result.max).toBe(45000);
            expect(result.label).toBe('40000 – 45000 MDL');
        }
    });

    it('keeps a single-sided original bound and does not invent the missing side', () => {
        const original: SalaryOriginal = { min: 40000, max: null, currency: 'MDL' };
        const result = computeDisplaySalary(original, 'USD', snapshot({ EUR_USD: 1.08 }));

        expect(result.conversionUnavailable).toBe(true);
        expect(result.min).toBe(40000);
        expect(result.max).toBeNull();
        expect(result.label).toBe('40000 MDL');
        expect(result.label).not.toMatch(/USD/);
    });

    it('still converts a vacancy whose pair is present when another pair is missing', () => {
        const rates = snapshot({ MDL_EUR: 0.052 });

        const missing = computeDisplaySalary(eurRange, 'USD', rates);
        const available = computeDisplaySalary(mdlRange, 'EUR', rates);

        expect(missing.conversionUnavailable).toBe(true);
        expect(missing.min).toBe(2500);
        expect(missing.max).toBe(3000);
        expect(missing.label).toBe('2500 – 3000 EUR');
        expect(missing.label).not.toMatch(/USD/);

        expect(available.conversionUnavailable).toBe(false);
        expect(available.min).toBe(2100);
        expect(available.max).toBe(2350);
        expect(available.label).toBe('2100 – 2350 EUR');
        expect(available.min).not.toBe(40000);
        expect(available.max).not.toBe(45000);
    });

    it('does not mark same-currency display as unavailable when the snapshot has no pairs', () => {
        const result = computeDisplaySalary(mdlRange, 'MDL', snapshot({}));

        expect(result.conversionUnavailable).toBe(false);
        expect(result.min).toBe(40000);
        expect(result.max).toBe(45000);
        expect(result.label).toBe('40000 – 45000 MDL');
    });
});

describe('computeDisplaySalary presentation in the active language (spec 005 FR-403)', () => {
    const NBSP = '\u00a0';

    it.each([
        { locale: 'en', same: '40,000 – 45,000 MDL', converted: '2,100 – 2,350 EUR' },
        { locale: 'ro', same: '40.000 – 45.000 MDL', converted: '2.100 – 2.350 EUR' },
        { locale: 'ru', same: `40${NBSP}000 – 45${NBSP}000 MDL`, converted: `2${NBSP}100 – 2${NBSP}350 EUR` },
    ])('$locale formats original and converted labels without changing the rounded bounds', ({ locale, same, converted }) => {
        const number = createFormatter(locale).number;
        const rates = snapshot({ MDL_EUR: 0.052 });

        const original = computeDisplaySalary(mdlRange, 'MDL', rates, number);
        const display = computeDisplaySalary(mdlRange, 'EUR', rates, number);

        expect(original.label).toBe(same);
        expect(display.label).toBe(converted);
        expect(display.min).toBe(2100);
        expect(display.max).toBe(2350);
    });

    it('formats the original salary shown when conversion is unavailable', () => {
        const result = computeDisplaySalary(mdlRange, 'USD', snapshot({}), createFormatter('ro').number);

        expect(result.conversionUnavailable).toBe(true);
        expect(result.label).toBe('40.000 – 45.000 MDL');
    });
});

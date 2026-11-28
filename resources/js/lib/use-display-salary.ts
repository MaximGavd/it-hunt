import { useFormat } from '@/lib/i18n';
import { convertAmount, convertRange, formatSalaryRangeLabel } from '@/lib/salary-format';
import { usePage } from '@inertiajs/react';

export type SalaryOriginal = {
    min: number | null;
    max: number | null;
    currency: string | null;
    /** hour, day, month or year; absent when the employer did not say. */
    period?: string;
    /** gross or net; absent when the employer did not say. */
    basis?: string;
};

export type ExchangeRateEntry = {
    rate: number;
    as_of: string;
    source: string;
};

export type ExchangeRatesMap = Record<string, ExchangeRateEntry>;

export type DisplaySalary = {
    label: string | null;
    conversionUnavailable: boolean;
    displayCurrency: string;
    min: number | null;
    max: number | null;
};

type LiveCurrencyPage = {
    settings?: { currency?: string };
    exchangeRates?: ExchangeRatesMap;
};

export function computeDisplaySalary(
    original: SalaryOriginal | null | undefined,
    displayCurrency: string,
    exchangeRates: ExchangeRatesMap | undefined,
    formatNumber?: (value: number) => string,
): DisplaySalary {
    const currency = displayCurrency.toUpperCase();

    if (original == null || (original.min == null && original.max == null)) {
        return {
            label: null,
            conversionUnavailable: false,
            displayCurrency: currency,
            min: null,
            max: null,
        };
    }

    const published = (original.currency ?? '').toUpperCase();

    if (published === '' || published === currency) {
        return {
            label: formatSalaryRangeLabel(original.min, original.max, published || currency, formatNumber),
            conversionUnavailable: false,
            displayCurrency: published || currency,
            min: original.min,
            max: original.max,
        };
    }

    const entry = exchangeRates?.[`${published}_${currency}`];
    const rate = entry?.rate;

    if (rate == null || rate <= 0) {
        return {
            label: formatSalaryRangeLabel(original.min, original.max, published, formatNumber),
            conversionUnavailable: true,
            displayCurrency: currency,
            min: original.min,
            max: original.max,
        };
    }

    if (original.min != null && original.max != null) {
        const range = convertRange(original.min, original.max, rate);

        return {
            label: formatSalaryRangeLabel(range.min, range.max, currency, formatNumber),
            conversionUnavailable: false,
            displayCurrency: currency,
            min: range.min,
            max: range.max,
        };
    }

    const converted = convertAmount((original.min ?? original.max) as number, rate);
    const min = original.min == null ? null : converted;
    const max = original.max == null ? null : converted;

    return {
        label: formatSalaryRangeLabel(min, max, currency, formatNumber),
        conversionUnavailable: false,
        displayCurrency: currency,
        min,
        max,
    };
}

export function useDisplaySalary(original: SalaryOriginal | null | undefined): DisplaySalary {
    const { settings, exchangeRates } = usePage<LiveCurrencyPage>().props;
    const displayCurrency = settings?.currency ?? 'EUR';
    const format = useFormat();

    // Amounts written with the active language's digit grouping (spec 005 FR-403).
    return computeDisplaySalary(original, displayCurrency, exchangeRates, format.number);
}

/**
 * Client mirror of PHP SalaryFormatter / CurrencyConverter for live currency
 * switch. This module is the only client entry point for 25/50 rounding.
 *
 * Rule: ÷25 exact → keep; else nearest 50; midpoint → up.
 * Range bounds round independently; rounded min is clamped so it never exceeds
 * rounded max; equal bounds collapse at the call site.
 */

export function roundDisplay(value: number): number {
    const n = Math.trunc(value);

    if (n % 25 === 0) {
        return n;
    }

    const lower = Math.trunc(n / 50) * 50;
    const upper = lower + 50;
    const distToLower = n - lower;
    const distToUpper = upper - n;

    if (distToUpper < distToLower) {
        return upper;
    }

    if (distToLower < distToUpper) {
        return lower;
    }

    return upper;
}

export function roundRange(min: number, max: number): { min: number; max: number; single: boolean } {
    let roundedMin = roundDisplay(min);
    const roundedMax = roundDisplay(max);

    if (roundedMin > roundedMax) {
        roundedMin = roundedMax;
    }

    return {
        min: roundedMin,
        max: roundedMax,
        single: roundedMin === roundedMax,
    };
}

/** converted = original × rate, then 25/50 display rounding (FR-320, FR-112). */
export function convertAmount(amount: number, rate: number): number {
    return roundDisplay(Math.round(amount * rate));
}

export function convertRange(min: number, max: number, rate: number): { min: number; max: number; single: boolean } {
    return roundRange(Math.round(min * rate), Math.round(max * rate));
}

/**
 * Builds the display string from already-rounded bounds. `formatNumber` only
 * changes how each amount is written (spec 005 FR-403: `Intl` digits for the
 * active language); the default keeps the plain digits used by 004.
 */
export function formatSalaryRangeLabel(
    min: number | null,
    max: number | null,
    currency: string,
    formatNumber: (value: number) => string = String,
): string | null {
    if (min == null && max == null) {
        return null;
    }

    const suffix = currency === '' ? '' : ` ${currency}`;

    if (min != null && max != null) {
        if (min === max) {
            return `${formatNumber(min)}${suffix}`;
        }

        return `${formatNumber(min)} – ${formatNumber(max)}${suffix}`;
    }

    return `${formatNumber((min ?? max) as number)}${suffix}`;
}

/**
 * A currency as the Vacancy board writes it under the salary: the symbol, then the code ("€ EUR").
 * A code `Intl` does not know, or one whose symbol is the code itself, comes back as the bare code.
 */
export function currencyLabel(code: string): string {
    const upper = code.trim().toUpperCase();

    try {
        const symbol = new Intl.NumberFormat('en', { style: 'currency', currency: upper, currencyDisplay: 'narrowSymbol' })
            .formatToParts(0)
            .find((part) => part.type === 'currency')?.value;

        return symbol && symbol !== upper ? `${symbol} ${upper}` : upper;
    } catch {
        return upper;
    }
}

import { useFormat, useT } from '@/lib/i18n';
import { currencyLabel, formatSalaryRangeLabel } from '@/lib/salary-format';
import { useDisplaySalary, type SalaryOriginal } from '@/lib/use-display-salary';
import { salaryTermsText } from '@/lib/vacancy-detail';
import { memo, useId } from 'react';

export type VacancySalaryVariant = 'detail' | 'compact' | 'card' | 'hero' | 'line' | 'row';

type VacancySalaryProps = {
    original: SalaryOriginal | null | undefined;
    /**
     * `detail` is the vacancy page; `compact` is wishlist/recommendation rows; `card` is the Jobs board result
     * card: display font, with "/ month" after the range. `hero` is the salary row of the Vacancy board header
     * (large range, "/ month", the display currency); `line` is the plain range inside a similar-job card;
     * `row` is the display-font range of a Dashboard top-match row.
     */
    variant?: VacancySalaryVariant;
};

/**
 * Shared Talent vacancy salary for search, vacancy detail, and future
 * wishlist/recommendation surfaces (FR-301, SC-305).
 *
 * Import from `@/components/vacancy-salary`. Pair with `useDisplaySalary`
 * from `@/lib/use-display-salary` when a surface needs the computed display
 * without this markup.
 */
export const VacancySalary = memo(function VacancySalary({ original, variant = 'detail' }: VacancySalaryProps) {
    const display = useDisplaySalary(original);
    const unavailableNoteId = useId();
    const { t } = useT();
    const format = useFormat();

    if (display.label == null || original == null) {
        return null;
    }

    const card = variant === 'card';
    const hero = variant === 'hero';
    const compact = variant !== 'detail' && !hero;
    const published = (original.currency ?? '').toUpperCase();
    const unavailable = display.conversionUnavailable;
    const converted = !unavailable && published !== '' && published !== display.displayCurrency;
    // Only what the employer stated: no period or tax basis is assumed when one is missing (spec 028 AC-2).
    const terms = salaryTermsText(original, t);
    const originalLabel = converted && !compact ? formatSalaryRangeLabel(original.min, original.max, published, format.number) : null;

    return (
        <div aria-describedby={unavailable ? unavailableNoteId : undefined}>
            {card ? (
                <div className="flex items-baseline gap-2">
                    <span className="font-display text-base font-semibold">{display.label}</span>
                    {terms !== '' && <span className="text-muted-foreground text-[13px]">{terms}</span>}
                </div>
            ) : hero ? (
                <div className="flex flex-wrap items-baseline gap-2.5 border-t border-[#22222b] pt-5">
                    <span className="font-display text-[28px] font-semibold tracking-[-0.01em]">{display.label}</span>
                    {terms !== '' && <span className="text-[15px] text-[#8b8b96]">{terms}</span>}
                    <span className="ml-auto text-[13px] text-[#8b8b96]">
                        {t('Shown in :currency · change in settings', { currency: currencyLabel(display.displayCurrency) })}
                    </span>
                </div>
            ) : variant === 'line' ? (
                <div className="text-sm">{display.label}</div>
            ) : variant === 'row' ? (
                <div className="font-display text-sm font-semibold whitespace-nowrap text-[#c9c9d1]">{display.label}</div>
            ) : (
                <div className={compact ? 'text-sm font-semibold' : 'text-xl font-semibold'}>{display.label}</div>
            )}
            {originalLabel != null ? <div className="text-muted-foreground text-sm">{t('Original :salary', { salary: originalLabel })}</div> : null}
            {unavailable ? (
                <p id={unavailableNoteId} className={compact ? 'sr-only' : 'text-muted-foreground mt-1 max-w-xs text-sm'}>
                    {t('Conversion to :currency unavailable. Showing the original published salary.', { currency: display.displayCurrency })}
                </p>
            ) : converted && !compact ? (
                <p className="text-muted-foreground mt-1 max-w-xs text-xs">
                    {t('Approximate conversion to :currency. Rates may differ from real-time market values.', { currency: display.displayCurrency })}
                </p>
            ) : null}
        </div>
    );
});

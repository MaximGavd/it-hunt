import { useFormat, useT } from '@/lib/i18n';
import { formatSalaryRangeLabel } from '@/lib/salary-format';
import { useDisplaySalary, type SalaryOriginal } from '@/lib/use-display-salary';
import { memo, useId } from 'react';

export type VacancySalaryVariant = 'detail' | 'compact' | 'card';

type VacancySalaryProps = {
    original: SalaryOriginal | null | undefined;
    /**
     * `detail` is the vacancy page; `compact` is wishlist/recommendation rows; `card` is the Jobs board result
     * card: display font, with "/ month" after the range.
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
    const compact = variant !== 'detail';
    const published = (original.currency ?? '').toUpperCase();
    const unavailable = display.conversionUnavailable;
    const converted = !unavailable && published !== '' && published !== display.displayCurrency;
    const originalLabel = converted && !compact ? formatSalaryRangeLabel(original.min, original.max, published, format.number) : null;

    return (
        <div aria-describedby={unavailable ? unavailableNoteId : undefined}>
            {card ? (
                <div className="flex items-baseline gap-2">
                    <span className="font-display text-base font-semibold">{display.label}</span>
                    {(original.period ?? 'month') === 'month' && <span className="text-muted-foreground text-[13px]">/ {t('month')}</span>}
                </div>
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

import { useT } from '@/lib/i18n';
import { factorColor, matchFactorLabel } from '@/lib/labels';
import { cn } from '@/lib/utils';

interface FactorBarsProps {
    /** Factor name to a 0 to 1 value (`ai_factors`). */
    factors: Record<string, number>;
    /** Optional one-line note per factor name. */
    notes?: Record<string, string | null | undefined>;
    className?: string;
}

/** Horizontal bars for the explainable match factors. */
export default function FactorBars({ factors, notes, className }: FactorBarsProps) {
    const { t } = useT();
    const entries = Object.entries(factors);

    if (entries.length === 0) return null;

    return (
        <ul data-slot="factor-bars" className={cn('flex flex-col gap-3', className)}>
            {entries.map(([name, raw]) => {
                const value = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
                const percent = Math.round(value * 100);
                const label = matchFactorLabel(name, t);
                const note = notes?.[name];

                return (
                    <li key={name} className="flex flex-col gap-1">
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                            <span className="text-foreground">{label}</span>
                            <span className="num text-text-secondary text-xs">{percent}%</span>
                        </div>
                        <div
                            role="progressbar"
                            aria-label={label}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={percent}
                            className="bg-border h-1.5 w-full overflow-hidden rounded-full"
                        >
                            <div className="h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: factorColor(value) }} />
                        </div>
                        {note ? <p className="text-text-secondary text-xs">{note}</p> : null}
                    </li>
                );
            })}
        </ul>
    );
}

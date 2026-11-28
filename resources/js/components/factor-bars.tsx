import { useT } from '@/lib/i18n';
import { factorColor, matchFactorLabel } from '@/lib/labels';
import { cn } from '@/lib/utils';

interface FactorBarsProps {
    /** Factor name to a 0 to 1 value (`ai_factors`). */
    factors: Record<string, number>;
    /** Optional one-line note per factor name. */
    notes?: Record<string, string | null | undefined>;
    /** `board` is the Vacancy board's match panel: larger rows, a plain mono number, a 6 px track. */
    variant?: 'default' | 'board';
    className?: string;
}

/** Horizontal bars for the explainable match factors. */
export default function FactorBars({ factors, notes, variant = 'default', className }: FactorBarsProps) {
    const { t } = useT();
    const entries = Object.entries(factors);
    const board = variant === 'board';

    if (entries.length === 0) return null;

    return (
        <ul data-slot="factor-bars" className={cn('flex flex-col', board ? 'gap-3.5' : 'gap-3', className)}>
            {entries.map(([name, raw]) => {
                const value = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
                const percent = Math.round(value * 100);
                const label = matchFactorLabel(name, t);
                const note = notes?.[name];

                return (
                    <li key={name} className={cn('flex flex-col', board ? 'gap-1.5' : 'gap-1')}>
                        <div className={cn('flex justify-between gap-2 text-sm', !board && 'items-baseline')}>
                            <span className={board ? 'font-medium text-[#e4e4e9]' : 'text-foreground'}>{label}</span>
                            {board ? (
                                <span className="font-mono text-[#c9c9d1]">{percent}</span>
                            ) : (
                                <span className="num text-text-secondary text-xs">{percent}%</span>
                            )}
                        </div>
                        <div
                            role="progressbar"
                            aria-label={label}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={percent}
                            className={cn('w-full overflow-hidden', board ? 'h-1.5 rounded-[3px] bg-[#22222b]' : 'bg-border h-1.5 rounded-full')}
                        >
                            <div
                                className={cn('h-full', !board && 'rounded-full')}
                                style={{ width: `${percent}%`, backgroundColor: factorColor(value) }}
                            />
                        </div>
                        {note ? <p className={board ? 'text-[13px] text-[#9a9aa6]' : 'text-text-secondary text-xs'}>{note}</p> : null}
                    </li>
                );
            })}
        </ul>
    );
}

import { Input } from '@/components/ui/input';
import { useT } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronUp } from 'lucide-react';

/**
 * Number input with exactly two custom arrows (design-rules §3.4) — native
 * spinners are removed globally in app.css. Arrows follow the theme text color.
 */
interface NumberInputProps {
    id?: string;
    value: number | '';
    onChange: (value: number | '') => void;
    min?: number;
    max?: number;
    step?: number;
    placeholder?: string;
    /** Short fixed text inside the field's left edge, e.g. the currency code. */
    prefix?: string;
    /** Short fixed text left of the arrows, e.g. "/ month". */
    suffix?: string;
    /** Extra classes for the field itself (height, radius, fill). */
    inputClassName?: string;
}

export default function NumberInput({ id, value, onChange, min, max, step = 1, placeholder, prefix, suffix, inputClassName }: NumberInputProps) {
    const { t } = useT();
    const clamp = (n: number) => Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(min ?? 0, n));
    const bump = (delta: number) => onChange(clamp((value === '' ? (min ?? 0) : Number(value)) + delta));

    return (
        <div className="relative">
            {prefix ? (
                <span
                    className="text-text-secondary pointer-events-none absolute top-0 left-3 flex h-full items-center text-sm"
                    data-slot="number-input-prefix"
                >
                    {prefix}
                </span>
            ) : null}
            {suffix ? (
                <span
                    className="text-text-secondary pointer-events-none absolute top-0 right-9 flex h-full items-center text-[13px]"
                    data-slot="number-input-suffix"
                >
                    {suffix}
                </span>
            ) : null}
            <Input
                id={id}
                type="number"
                inputMode="numeric"
                min={min}
                max={max}
                step={step}
                value={value}
                placeholder={placeholder}
                onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
                className={cn(prefix ? 'pr-8 pl-12' : 'pr-8', suffix && 'pr-24', inputClassName)}
            />
            <div className="absolute top-0 right-1 flex h-full flex-col justify-center">
                <button
                    type="button"
                    tabIndex={-1}
                    aria-label={t('Increase value')}
                    onClick={() => bump(step)}
                    className="text-foreground/60 hover:text-foreground flex h-4 w-6 items-center justify-center transition-colors duration-200 ease-in-out"
                >
                    <ChevronUp className="size-3.5" aria-hidden />
                </button>
                <button
                    type="button"
                    tabIndex={-1}
                    aria-label={t('Decrease value')}
                    onClick={() => bump(-step)}
                    className="text-foreground/60 hover:text-foreground flex h-4 w-6 items-center justify-center transition-colors duration-200 ease-in-out"
                >
                    <ChevronDown className="size-3.5" aria-hidden />
                </button>
            </div>
        </div>
    );
}

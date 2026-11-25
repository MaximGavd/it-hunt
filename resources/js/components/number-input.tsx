import { Input } from '@/components/ui/input';
import { useT } from '@/lib/i18n';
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
}

export default function NumberInput({ id, value, onChange, min, max, step = 1, placeholder }: NumberInputProps) {
    const { t } = useT();
    const clamp = (n: number) => Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(min ?? 0, n));
    const bump = (delta: number) => onChange(clamp((value === '' ? (min ?? 0) : Number(value)) + delta));

    return (
        <div className="relative">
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
                className="pr-8"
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

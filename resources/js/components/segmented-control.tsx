import { nextSegmentIndex } from '@/lib/input-logic';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';
import { useRef, type KeyboardEvent } from 'react';

export interface SegmentedOption<T extends string = string> {
    value: T;
    label: string;
    disabled?: boolean;
}

interface SegmentedControlProps<T extends string = string> {
    value: T;
    onChange: (value: T) => void;
    options: SegmentedOption<T>[];
    /** Accessible name of the group; give this or `aria-labelledby`. */
    'aria-label'?: string;
    'aria-labelledby'?: string;
    className?: string;
    /**
     * `quiet` is the sort switch of the Jobs board: a darker well and a grey active segment instead of the primary fill.
     * `choice` is the work-type picker of the My profile board: separate outlined buttons, the chosen one red-edged with a check.
     */
    variant?: 'solid' | 'quiet' | 'choice';
}

/** Radio group drawn as joined segments: roving tabindex, arrow keys move and select, Home and End jump. */
export default function SegmentedControl<T extends string = string>({
    value,
    onChange,
    options,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    className,
    variant = 'solid',
}: SegmentedControlProps<T>) {
    const quiet = variant === 'quiet';
    const choice = variant === 'choice';
    const refs = useRef<(HTMLButtonElement | null)[]>([]);
    const selected = options.findIndex((option) => option.value === value);
    // With no (or a disabled) selection, the first enabled segment takes the tab stop.
    const tabStop = selected >= 0 && !options[selected].disabled ? selected : options.findIndex((option) => !option.disabled);

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        let target = nextSegmentIndex(event.key, index, options.length);
        if (target === null) return;
        event.preventDefault();

        // Skip disabled segments, stepping in the key's direction.
        const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'End' ? -1 : 1;
        for (let guard = 0; guard < options.length && options[target].disabled; guard++) {
            target = (target + step + options.length) % options.length;
        }
        if (options[target].disabled) return;

        refs.current[target]?.focus();
        onChange(options[target].value);
    };

    return (
        <div
            role="radiogroup"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            data-slot="segmented-control"
            className={cn(
                choice
                    ? 'flex flex-wrap items-center gap-2'
                    : cn(
                          'inline-flex w-fit items-center border',
                          quiet ? 'gap-1 rounded-[10px] border-[#23232c] bg-[#131319] p-1' : 'bg-field border-input gap-0.5 rounded-md p-0.5',
                      ),
                className,
            )}
        >
            {options.map((option, index) => {
                const checked = option.value === value;

                return (
                    <button
                        key={option.value}
                        ref={(node) => {
                            refs.current[index] = node;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        disabled={option.disabled}
                        tabIndex={index === tabStop ? 0 : -1}
                        onClick={() => onChange(option.value)}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        className={cn(
                            'focus-visible:ring-ring/50 font-medium whitespace-nowrap transition-[color,background-color,box-shadow] duration-200 ease-in-out outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
                            choice
                                ? 'inline-flex h-10 cursor-pointer items-center gap-2 rounded-[9px] border px-3.5 text-sm'
                                : quiet
                                  ? 'h-8 rounded-[7px] px-3 text-[13px]'
                                  : 'rounded-sm px-3 py-1 text-sm',
                            choice
                                ? checked
                                    ? 'text-foreground border-[#fb3d46] bg-[rgba(251,61,70,0.08)]'
                                    : 'border-[#2c2c36] text-[#b4b4be] hover:border-[#45454f] hover:bg-[#1c1c25]'
                                : checked
                                  ? quiet
                                      ? 'text-foreground bg-[#262630]'
                                      : 'bg-primary text-primary-foreground'
                                  : quiet
                                    ? 'hover:text-foreground text-[#9a9aa6]'
                                    : 'text-text-secondary hover:text-foreground',
                        )}
                    >
                        {choice && checked ? <Check aria-hidden className="size-3.5 stroke-[3] text-[#fb3d46]" /> : null}
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

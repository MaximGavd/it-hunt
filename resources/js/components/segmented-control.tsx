import { nextSegmentIndex } from '@/lib/input-logic';
import { cn } from '@/lib/utils';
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
}

/** Radio group drawn as joined segments: roving tabindex, arrow keys move and select, Home and End jump. */
export default function SegmentedControl<T extends string = string>({
    value,
    onChange,
    options,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    className,
}: SegmentedControlProps<T>) {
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
            className={cn('bg-field border-input inline-flex w-fit items-center gap-0.5 rounded-md border p-0.5', className)}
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
                            'focus-visible:ring-ring/50 rounded-sm px-3 py-1 text-sm font-medium whitespace-nowrap transition-[color,background-color,box-shadow] duration-200 ease-in-out outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
                            checked ? 'bg-primary text-primary-foreground' : 'text-text-secondary hover:text-foreground',
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

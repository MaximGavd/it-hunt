import { useT } from '@/lib/i18n';
import { addChips, removeLastChip } from '@/lib/input-logic';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';

interface ChipInputProps {
    value: string[];
    onChange: (tags: string[]) => void;
    /** Accessible name of the text field. */
    'aria-label'?: string;
    placeholder?: string;
    disabled?: boolean;
    id?: string;
    className?: string;
    /** `board` is the My profile field: a 52 px well, square-ish chips and a placeholder that stays visible. */
    variant?: 'default' | 'board';
}

/** Tag field: Enter or comma adds, Backspace on an empty field removes the last, every tag has a labelled remove button. */
export default function ChipInput({
    value,
    onChange,
    'aria-label': ariaLabel,
    placeholder,
    disabled = false,
    id,
    className,
    variant = 'default',
}: ChipInputProps) {
    const board = variant === 'board';
    const { t } = useT();
    const [draft, setDraft] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);
    const generatedId = useId();
    const inputId = id ?? generatedId;

    const commit = () => {
        if (draft.trim() === '') {
            setDraft('');
            return;
        }
        onChange(addChips(value, draft));
        setDraft('');
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' || event.key === ',') {
            // Enter must never submit the surrounding form while a tag is being typed.
            event.preventDefault();
            commit();
        } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
            onChange(removeLastChip(value));
        }
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const next = event.target.value;
        // A pasted "a, b, c" arrives in one change event, so split on commas here too.
        if (next.includes(',')) {
            onChange(addChips(value, next));
            setDraft('');
        } else {
            setDraft(next);
        }
    };

    const remove = (index: number) => {
        onChange(value.filter((_, i) => i !== index));
        inputRef.current?.focus();
    };

    return (
        <div
            data-slot="chip-input"
            className={cn(
                'border-input bg-field flex w-full flex-wrap items-center gap-1.5 border transition-[color,box-shadow,border-color] duration-200 ease-in-out',
                board
                    ? 'focus-within:ring-accent-blue min-h-[52px] rounded-[10px] border-[#262630] p-2 focus-within:ring-2 hover:border-[#3a3a46]'
                    : 'focus-within:border-ring focus-within:ring-ring/50 min-h-9 rounded-md px-2 py-1.5 focus-within:ring-[3px]',
                disabled && 'cursor-not-allowed opacity-50',
                className,
            )}
            onClick={() => inputRef.current?.focus()}
        >
            {value.map((tag, index) => (
                <span
                    key={tag}
                    className={
                        board
                            ? 'inline-flex h-8 items-center gap-1 rounded-[7px] border border-[#2c2c36] bg-[#1f1f28] pr-1.5 pl-3 text-sm text-[#e4e4e9]'
                            : 'bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs font-medium'
                    }
                >
                    {tag}
                    <button
                        type="button"
                        disabled={disabled}
                        aria-label={t('Remove :tag', { tag })}
                        onClick={(event) => {
                            event.stopPropagation();
                            remove(index);
                        }}
                        className={cn(
                            'focus-visible:ring-ring/50 inline-flex items-center justify-center outline-none focus-visible:ring-[3px]',
                            board
                                ? 'size-[22px] rounded-md text-[#8b8b96] transition-colors duration-200 ease-in-out hover:text-white'
                                : 'text-text-secondary hover:text-foreground size-4 rounded-full',
                        )}
                    >
                        <X aria-hidden="true" className={board ? 'size-3 stroke-[2.5]' : 'size-3'} />
                    </button>
                </span>
            ))}
            <input
                ref={inputRef}
                id={inputId}
                type="text"
                value={draft}
                disabled={disabled}
                aria-label={ariaLabel}
                placeholder={board || value.length === 0 ? placeholder : undefined}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onBlur={commit}
                className={cn(
                    'placeholder:text-muted-foreground flex-1 bg-transparent text-sm outline-none',
                    board ? 'h-8 min-w-[120px] basis-[120px] px-2' : 'min-w-24 py-0.5',
                )}
            />
        </div>
    );
}

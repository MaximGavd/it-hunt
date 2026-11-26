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
}

/** Tag field: Enter or comma adds, Backspace on an empty field removes the last, every tag has a labelled remove button. */
export default function ChipInput({ value, onChange, 'aria-label': ariaLabel, placeholder, disabled = false, id, className }: ChipInputProps) {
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
                'border-input bg-field focus-within:border-ring focus-within:ring-ring/50 flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-md border px-2 py-1.5 transition-[color,box-shadow] duration-200 ease-in-out focus-within:ring-[3px]',
                disabled && 'cursor-not-allowed opacity-50',
                className,
            )}
            onClick={() => inputRef.current?.focus()}
        >
            {value.map((tag, index) => (
                <span
                    key={tag}
                    className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs font-medium"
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
                        className="text-text-secondary hover:text-foreground focus-visible:ring-ring/50 inline-flex size-4 items-center justify-center rounded-full outline-none focus-visible:ring-[3px]"
                    >
                        <X aria-hidden="true" className="size-3" />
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
                placeholder={value.length === 0 ? placeholder : undefined}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onBlur={commit}
                className="placeholder:text-muted-foreground min-w-24 flex-1 bg-transparent py-0.5 text-sm outline-none"
            />
        </div>
    );
}

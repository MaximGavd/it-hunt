import { useT } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { FileText, Upload } from 'lucide-react';
import { type DragEvent, useId, useRef, useState } from 'react';

interface FileDropProps {
    id?: string;
    file: File | null;
    onChange: (file: File | null) => void;
    /** The `accept` attribute, e.g. `.pdf,.doc`. */
    accept?: string;
    required?: boolean;
    invalid?: boolean;
    /** `stacked` is the drop zone of the Vacancy board: centred icon, "Drop your file or browse", then `hint`. */
    variant?: 'inline' | 'stacked';
    /** Small line under the prompt in the stacked drop zone, e.g. the size limit. */
    hint?: string;
    className?: string;
}

/**
 * A styled drop zone over a visually hidden file input (design-rules §3.4: no native control).
 * The input stays in the tab order and carries the label, so keyboard and screen-reader
 * users get the same control; a dropped file is copied onto it so form validation sees it.
 */
export default function FileDrop({ id, file, onChange, accept, required, invalid, variant = 'inline', hint, className }: FileDropProps) {
    const { t } = useT();
    const generated = useId();
    const inputId = id ?? generated;
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const stacked = variant === 'stacked';

    const onDrop = (event: DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        setDragging(false);
        const dropped = event.dataTransfer.files?.[0];
        if (!dropped) return;
        if (inputRef.current) inputRef.current.files = event.dataTransfer.files;
        onChange(dropped);
    };

    return (
        <label
            htmlFor={inputId}
            data-slot="file-drop"
            data-dragging={dragging || undefined}
            onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
                'border-input text-muted-foreground hover:text-foreground hover:border-foreground/40 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-ring/50 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed px-4 py-3 text-sm transition-colors duration-200 ease-in-out has-[:focus-visible]:ring-[3px]',
                stacked &&
                    'flex-col gap-1.5 rounded-[10px] border-[#34343f] bg-[#0f0f14] px-4 py-5 text-center text-[#e4e4e9] hover:border-[#3a3a46] hover:text-[#e4e4e9]',
                dragging && 'border-foreground/60 text-foreground',
                invalid && 'border-destructive',
                className,
            )}
        >
            <input
                ref={inputRef}
                id={inputId}
                type="file"
                required={required}
                accept={accept}
                aria-invalid={invalid || undefined}
                onChange={(event) => onChange(event.target.files?.[0] ?? null)}
                className="sr-only"
            />
            {file ? (
                <FileText className={cn('shrink-0', stacked ? 'size-[22px] text-[#8b8b96]' : 'size-5')} aria-hidden />
            ) : (
                <Upload className={cn('shrink-0', stacked ? 'size-[22px] text-[#8b8b96]' : 'size-5')} aria-hidden />
            )}
            {stacked && !file ? (
                <>
                    <span>
                        {t('Drop your file or')} <span className="text-[#8db5ff]">{t('browse')}</span>
                    </span>
                    {hint ? <span className="text-xs text-[#8b8b96]">{hint}</span> : null}
                </>
            ) : (
                <span className={cn('min-w-0 truncate', file && 'text-foreground font-medium')}>
                    {file ? file.name : t('Choose a file or drop it here')}
                </span>
            )}
        </label>
    );
}

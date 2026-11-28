import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

/**
 * Project-styled dropdown (design-rules §3.4/§4.2): custom minimal arrow and
 * custom option panel — native <select> styling is banned. Radix disallows
 * item value="", so the empty option is mapped to a sentinel internally.
 *
 * `side="top"` renders a drop-up (footer-selectors spec): the chevron points
 * UP at rest and rotates when open; Radix collision detection flips the panel
 * downward automatically if there is no room above.
 */
const EMPTY = '__any__';

export interface SimpleSelectOption {
    value: string;
    label: string;
}

interface SimpleSelectProps {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    options: SimpleSelectOption[];
    placeholder?: string;
    className?: string;
    ariaLabel?: string;
    side?: 'top' | 'bottom';
    /** Classes for the option panel and for each option (the Jobs board dresses both). */
    contentClassName?: string;
    itemClassName?: string;
}

export default function SimpleSelect({
    id,
    value,
    onChange,
    options,
    placeholder,
    className,
    ariaLabel,
    side = 'bottom',
    contentClassName,
    itemClassName,
}: SimpleSelectProps) {
    const dropUpTrigger =
        side === 'top'
            ? '[&_svg]:rotate-180 [&[data-state=open]_svg]:rotate-0 [&_svg]:transition-transform [&_svg]:duration-200 [&_svg]:ease-in-out'
            : '';

    return (
        <Select value={value === '' ? EMPTY : value} onValueChange={(v) => onChange(v === EMPTY ? '' : v)}>
            <SelectTrigger id={id} className={cn(className ?? 'w-44', dropUpTrigger)} aria-label={ariaLabel}>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent side={side} className={contentClassName}>
                {options.map((o) => (
                    <SelectItem key={o.value || EMPTY} value={o.value === '' ? EMPTY : o.value} className={itemClassName}>
                        {o.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

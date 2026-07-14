import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

/**
 * Project-styled dropdown (design-rules §3.4/§4.2): custom minimal arrow and
 * custom option panel — native <select> styling is banned. Radix disallows
 * item value="", so the empty option is mapped to a sentinel internally.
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
}

export default function SimpleSelect({ id, value, onChange, options, placeholder, className, ariaLabel }: SimpleSelectProps) {
    return (
        <Select value={value === '' ? EMPTY : value} onValueChange={(v) => onChange(v === EMPTY ? '' : v)}>
            <SelectTrigger id={id} className={className ?? 'w-44'} aria-label={ariaLabel}>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
                {options.map((o) => (
                    <SelectItem key={o.value || EMPTY} value={o.value === '' ? EMPTY : o.value}>
                        {o.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

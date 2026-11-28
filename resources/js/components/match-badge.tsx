import { useT } from '@/lib/i18n';
import { categoryColor, matchCategoryLabel } from '@/lib/labels';
import { cn } from '@/lib/utils';

interface MatchBadgeProps {
    category: string | null | undefined;
    className?: string;
}

/** Category chip coloured from the match scale. */
export default function MatchBadge({ category, className }: MatchBadgeProps) {
    const { t } = useT();
    const color = categoryColor(category);

    return (
        <span
            data-slot="match-badge"
            className={cn('inline-flex w-fit items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap', className)}
            style={{
                color,
                borderColor: `color-mix(in srgb, ${color} 40%, transparent)`,
                backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)`,
            }}
        >
            {matchCategoryLabel(category, t)}
        </span>
    );
}

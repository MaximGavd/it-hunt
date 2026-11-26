import { useT } from '@/lib/i18n';
import { categoryColor, matchCategoryLabel } from '@/lib/labels';

/** Category chip of the boards: tinted fill, no border, optional mono score in front. */
export default function ScoreChip({ category, score }: { category: string | null | undefined; score?: number }) {
    const { t } = useT();
    const color = categoryColor(category);

    return (
        <span
            data-slot="score-chip"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap"
            style={{ color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`, height: score === undefined ? 22 : 26 }}
        >
            {score !== undefined && <span className="num">{score}%</span>}
            {matchCategoryLabel(category, t)}
        </span>
    );
}

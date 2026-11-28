import { useT } from '@/lib/i18n';
import { categoryColor, categoryForScore, matchCategoryLabel } from '@/lib/labels';
import { cn } from '@/lib/utils';

interface MatchRingProps {
    /** 0 to 100, or null when the application has no score yet. */
    score: number | null;
    /** Category from the matcher; derived from the score when omitted. */
    category?: string | null;
    /** False for the deterministic keyword fallback: the ring is grey and shows `kw`. */
    aiScored: boolean;
    /** Outer diameter in px. */
    size?: number;
    /** Thickness of the coloured band in px (the inner disc is `size - 2 * ringWidth`). */
    ringWidth?: number;
    /** Extra classes for the number in the middle, e.g. a larger mono size. */
    valueClassName?: string;
    className?: string;
}

/** Conic score ring in the category colour (redesign: shared components). */
export default function MatchRing({ score, category, aiScored, size = 44, ringWidth = 4, valueClassName, className }: MatchRingProps) {
    const { t } = useT();
    const hasScore = score !== null && !Number.isNaN(score);
    const value = hasScore ? Math.min(100, Math.max(0, score)) : 0;
    const resolved = category ?? categoryForScore(score);
    const color = aiScored ? categoryColor(resolved) : 'var(--match-none)';
    const base = aiScored ? t('AI match score') : t('Deterministic match score (AI unavailable)');
    const detail = [aiScored ? matchCategoryLabel(resolved, t) : '', hasScore ? `${Math.round(value)}%` : ''].filter(Boolean).join(' ');
    const label = detail ? `${base}: ${detail}` : base;

    return (
        <span
            role="img"
            aria-label={label}
            data-slot="match-ring"
            className={cn('relative inline-flex shrink-0 items-center justify-center rounded-full', className)}
            style={{
                width: size,
                height: size,
                background: `conic-gradient(${color} ${value}%, var(--border) 0)`,
            }}
        >
            <span
                aria-hidden="true"
                className={cn('num bg-card text-foreground flex items-center justify-center rounded-full text-xs font-semibold', valueClassName)}
                style={{ width: size - ringWidth * 2, height: size - ringWidth * 2, color: aiScored ? undefined : 'var(--match-none)' }}
            >
                {aiScored ? (hasScore ? Math.round(value) : '–') : 'kw'}
            </span>
        </span>
    );
}

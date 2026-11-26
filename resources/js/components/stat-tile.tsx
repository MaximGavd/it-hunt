import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface StatTileProps {
    label: ReactNode;
    value: ReactNode;
    /** Optional change note, e.g. `+3 this week`. */
    delta?: ReactNode;
    /** Colours the delta: up is success, down is destructive, anything else is neutral. */
    trend?: 'up' | 'down' | 'flat';
    className?: string;
}

/** Label, value and optional delta on a card surface. */
export default function StatTile({ label, value, delta, trend = 'flat', className }: StatTileProps) {
    return (
        <div data-slot="stat-tile" className={cn('bg-card text-card-foreground flex flex-col gap-1 rounded-xl border p-4', className)}>
            <span className="text-text-secondary text-xs font-medium">{label}</span>
            <span className="num text-foreground text-2xl font-semibold">{value}</span>
            {delta !== undefined && delta !== null && delta !== false ? (
                <span
                    data-trend={trend}
                    className={cn('num text-xs', trend === 'up' ? 'text-success' : trend === 'down' ? 'text-destructive' : 'text-text-secondary')}
                >
                    {delta}
                </span>
            ) : null}
        </div>
    );
}

import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface BracketFrameProps {
    /** The single element to frame. */
    children: ReactNode;
    className?: string;
}

const corners = [
    'top-0 left-0 border-t-2 border-l-2',
    'top-0 right-0 border-t-2 border-r-2',
    'bottom-0 left-0 border-b-2 border-l-2',
    'right-0 bottom-0 border-r-2 border-b-2',
];

/** Four red corner brackets around one child. */
export default function BracketFrame({ children, className }: BracketFrameProps) {
    return (
        <div data-slot="bracket-frame" className={cn('relative inline-block p-2', className)}>
            {corners.map((corner) => (
                <span key={corner} aria-hidden="true" className={cn('border-brand pointer-events-none absolute size-3', corner)} />
            ))}
            {children}
        </div>
    );
}

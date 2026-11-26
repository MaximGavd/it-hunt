import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface ScopeBackdropProps {
    children?: ReactNode;
    className?: string;
}

/** Wraps content over the `.scope-backdrop` utility: dot grid and concentric rings behind, content in front. */
export default function ScopeBackdrop({ children, className }: ScopeBackdropProps) {
    return (
        <div data-slot="scope-backdrop" className={cn('relative isolate', className)}>
            <div aria-hidden="true" className="scope-backdrop absolute inset-0 -z-10" />
            {children}
        </div>
    );
}

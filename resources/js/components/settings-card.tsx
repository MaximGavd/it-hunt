import { cn } from '@/lib/utils';
import { type ReactNode } from 'react';

interface SettingsCardProps {
    title: string;
    description?: string;
    children: ReactNode;
    /** Anchor target, e.g. the language card the third tab links to. */
    id?: string;
    /** Rose border for the danger card; never the brand red. */
    danger?: boolean;
}

/** One settings section: title and help text on the left, the form on the right (stacked on small screens). */
export default function SettingsCard({ title, description, children, id, danger = false }: SettingsCardProps) {
    const headingId = id ? `${id}-title` : undefined;

    return (
        <section
            id={id}
            aria-labelledby={headingId}
            data-slot="settings-card"
            className={cn(
                'bg-card text-card-foreground grid scroll-mt-6 gap-6 rounded-xl border p-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10',
                danger && 'border-rose-300 dark:border-rose-500/40',
            )}
        >
            <header className="space-y-1">
                <h3 id={headingId} className={cn('text-base font-medium', danger && 'text-rose-700 dark:text-rose-300')}>
                    {title}
                </h3>
                {description && <p className="text-muted-foreground text-sm">{description}</p>}
            </header>

            <div className="max-w-xl min-w-0">{children}</div>
        </section>
    );
}

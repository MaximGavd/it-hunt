import { cn } from '@/lib/utils';
import { useId, type ReactNode } from 'react';

interface SettingsCardProps {
    title: string;
    description?: string;
    children: ReactNode;
    /** Anchor target, e.g. the language card the third tab links to. */
    id?: string;
    /** The danger card: rose-tinted, with its action on the right; never the brand red. */
    danger?: boolean;
}

/** One settings section of the Account board: title and help text on the left, the form on the right (stacked when narrow). */
export default function SettingsCard({ title, description, children, id, danger = false }: SettingsCardProps) {
    const generatedId = useId();
    const headingId = `${id ?? generatedId}-title`;

    return (
        <section
            id={id}
            aria-labelledby={headingId}
            data-slot="settings-card"
            className={cn(
                'text-card-foreground flex scroll-mt-6 flex-wrap gap-7 rounded-[18px] border p-7',
                danger ? 'items-center gap-5 border-[#3a1d22] bg-[#140e10]' : 'bg-card border-[#23232c]',
            )}
        >
            <header className={cn('flex flex-col gap-1.5', danger ? 'flex-[1_1_320px]' : 'flex-[1_1_220px]')}>
                <h2 id={headingId} className="font-display text-lg font-semibold">
                    {title}
                </h2>
                {description && <p className={cn('text-sm', danger ? 'text-[#b4b4be]' : 'text-[#9a9aa6]')}>{description}</p>}
            </header>

            <div className={cn('min-w-0', danger ? 'flex-none' : 'flex-[2_1_360px]')}>{children}</div>
        </section>
    );
}

import Heading from '@/components/heading';
import { useT } from '@/lib/i18n';
import { activeSettingsTab, settingsTabs } from '@/lib/settings-tabs';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { useEffect, useState, type PropsWithChildren } from 'react';

/** Re-read the URL hash on anchor clicks and Inertia visits, so the active tab follows the address bar. */
function useLocationHash(): string {
    const [hash, setHash] = useState(() => (typeof window === 'undefined' ? '' : window.location.hash));

    useEffect(() => {
        const sync = () => setHash(window.location.hash);

        sync();
        window.addEventListener('hashchange', sync);
        document.addEventListener('inertia:navigate', sync);

        return () => {
            window.removeEventListener('hashchange', sync);
            document.removeEventListener('inertia:navigate', sync);
        };
    }, []);

    return hash;
}

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { t } = useT();
    const hash = useLocationHash();

    // When server-side rendering, we only render the layout on the client...
    if (typeof window === 'undefined') {
        return null;
    }

    const active = activeSettingsTab(window.location.pathname, hash);

    return (
        <div className="px-4 py-6">
            <div className="mx-auto max-w-4xl">
                <Heading title={t('Settings')} description={t('Manage your profile and account settings')} />

                <nav aria-label={t('Settings')} className="border-border mb-8 flex gap-1 overflow-x-auto border-b">
                    {settingsTabs(t).map((tab) => {
                        const current = tab.id === active;

                        return (
                            <Link
                                key={tab.id}
                                href={tab.href}
                                prefetch={tab.id !== 'language'}
                                aria-current={current ? 'page' : undefined}
                                className={cn(
                                    '-mb-px cursor-pointer border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-200 ease-in-out',
                                    current ? 'border-foreground text-foreground' : 'text-muted-foreground hover:text-foreground border-transparent',
                                )}
                            >
                                {tab.title}
                            </Link>
                        );
                    })}
                </nav>

                <div className="space-y-6">{children}</div>
            </div>
        </div>
    );
}

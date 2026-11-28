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
        <div className="flex w-full max-w-[1000px] flex-1 flex-col gap-7 px-6 py-[50px] md:px-10">
            <div className="flex flex-col gap-2">
                <h1 className="font-display text-4xl font-semibold tracking-[-0.025em]">{t('Settings')}</h1>
                <p className="text-base text-[#9a9aa6]">{t('Manage your profile and account settings')}</p>
            </div>

            <nav aria-label={t('Settings')} className="bg-card flex flex-wrap gap-1 self-start rounded-[11px] border border-[#23232c] p-1">
                {settingsTabs(t).map((tab) => {
                    const current = tab.id === active;

                    return (
                        <Link
                            key={tab.id}
                            href={tab.href}
                            prefetch={tab.id !== 'language'}
                            aria-current={current ? 'page' : undefined}
                            className={cn(
                                'focus-visible:ring-accent-blue flex h-9 cursor-pointer items-center rounded-lg px-3.5 text-sm font-medium transition-colors duration-200 ease-in-out outline-none focus-visible:ring-2',
                                current ? 'text-foreground bg-[#262630]' : 'text-[#9a9aa6] hover:text-white',
                            )}
                        >
                            {tab.title}
                        </Link>
                    );
                })}
            </nav>

            {children}
        </div>
    );
}

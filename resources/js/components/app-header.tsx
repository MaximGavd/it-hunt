import { Icon } from '@/components/icon';
import SettingsPopup from '@/layouts/app/popups-layout/settings';
import { useT } from '@/lib/i18n';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { CircleUser, Settings } from 'lucide-react';
import { useRef, useState, type MouseEvent } from 'react';
import AppLogoIcon from './app-logo-icon';

export function AppHeader() {
    const { auth } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);
    // The button that opened the popup, so Esc/close can hand focus back to it.
    const opener = useRef<HTMLElement | null>(null);
    const openSettings = (event: MouseEvent<HTMLElement>) => {
        opener.current = event.currentTarget;
        setOpen(true);
    };
    const { t } = useT();

    const itemClass =
        'hidden lg:flex items-center cursor-pointer rounded-sm py-1 px-2 transition-colors duration-200 ease-in-out hover:bg-accent hover:text-accent-foreground';

    return (
        <>
            <div className="border-sidebar-border/80 border-b">
                <div className="mx-auto flex h-16 items-center px-4 md:max-w-7xl">
                    {/* The logo is the link's only content, so it needs a name; the brand is never translated (glossary). */}
                    <Link href="/" prefetch aria-label="IT-Hunt" className="flex items-center space-x-2">
                        <AppLogoIcon />
                    </Link>

                    <div className="ml-auto flex items-center space-x-2">
                        <div className="relative flex items-center space-x-1">
                            {/* Below lg the labelled items are hidden; phones reach the same Settings popup through this
                                icon-only button (footer-selectors-spec Q6: mobile changes via the header popup). */}
                            <button
                                type="button"
                                onClick={openSettings}
                                aria-label={t('Settings')}
                                className="hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring/50 flex size-10 cursor-pointer items-center justify-center rounded-sm transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px] lg:hidden"
                            >
                                <Icon iconNode={Settings} className="size-5 opacity-80" />
                            </button>

                            <button type="button" onClick={openSettings} className={itemClass}>
                                <span className="mr-2">{t('Settings')}</span>
                                <Icon iconNode={Settings} className="size-5 opacity-80" />
                            </button>

                            {/* Join us (guest) XOR Profile (authenticated) — never both (header-footer-spec §2.1). */}
                            {auth.user ? (
                                <Link href="/dashboard" prefetch className={itemClass}>
                                    <span className="mr-2">{t('Profile')}</span>
                                    <Icon iconNode={CircleUser} className="size-5 opacity-80" />
                                </Link>
                            ) : (
                                <Link href="/login" className={itemClass}>
                                    <span className="mr-2">{t('Join us')}</span>
                                    <Icon iconNode={CircleUser} className="size-5 opacity-80" />
                                </Link>
                            )}
                        </div>
                    </div>

                    <SettingsPopup
                        open={open}
                        onClose={() => setOpen(false)}
                        onCloseAutoFocus={(event) => {
                            event.preventDefault();
                            opener.current?.focus();
                        }}
                    />
                </div>
            </div>
        </>
    );
}

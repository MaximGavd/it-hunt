import { Icon } from '@/components/icon';
import { Button } from '@/components/ui/button';
import SettingsPopup from '@/layouts/app/popups-layout/settings';
import { useT } from '@/lib/i18n';
import { type SettingsState } from '@/lib/settings-options';
import { headerAction, headerNav, settingsChipText } from '@/lib/shell-nav';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { CircleUser, Settings } from 'lucide-react';
import { useRef, useState, type MouseEvent } from 'react';
import AppLogoIcon from './app-logo-icon';

export function AppHeader() {
    const { auth, settings } = usePage<SharedData & { settings?: SettingsState }>().props;
    const [open, setOpen] = useState(false);
    // The button that opened the popup, so Esc/close can hand focus back to it.
    const opener = useRef<HTMLElement | null>(null);
    const openSettings = (event: MouseEvent<HTMLElement>) => {
        opener.current = event.currentTarget;
        setOpen(true);
    };
    const { t } = useT();

    const nav = headerNav(t);
    // Join us (guest) XOR Profile (authenticated) — never both (header-footer-spec §2.1).
    const action = headerAction(auth.user, t);

    const navLinkClass =
        'text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 cursor-pointer rounded-sm px-3 py-2 text-sm font-medium transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]';
    const chipClass =
        'text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring/50 flex cursor-pointer items-center rounded-sm px-2 py-1 text-sm transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]';

    return (
        <>
            <header className="border-sidebar-border/60 bg-background/80 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40 border-b backdrop-blur-md">
                <div className="mx-auto flex h-16 items-center gap-6 px-4 md:max-w-7xl">
                    {/* The logo is the link's only content, so it needs a name; the brand is never translated (glossary). */}
                    <Link href="/" prefetch aria-label="IT-Hunt" className="flex items-center space-x-2">
                        <AppLogoIcon />
                    </Link>

                    <nav aria-label={t('Main')} className="hidden items-center gap-1 lg:flex">
                        {nav.map((link) => (
                            <Link key={link.href + link.label} href={link.href} className={navLinkClass}>
                                {link.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="ml-auto flex items-center space-x-2">
                        <div className="relative flex items-center space-x-1">
                            {/* Below lg the labelled chip is hidden; phones reach the same Settings popup through this
                                icon-only button (footer-selectors-spec Q6: mobile changes via the header popup). */}
                            <button
                                type="button"
                                onClick={openSettings}
                                aria-label={t('Settings')}
                                className="hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring/50 flex size-10 cursor-pointer items-center justify-center rounded-sm transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px] lg:hidden"
                            >
                                <Icon iconNode={Settings} className="size-5 opacity-80" />
                            </button>

                            <button type="button" onClick={openSettings} aria-label={t('Settings')} className={`${chipClass} hidden lg:flex`}>
                                <span className="mr-2">{settingsChipText(settings, t)}</span>
                                <Icon iconNode={Settings} className="size-5 opacity-80" />
                            </button>

                            {action.kind === 'profile' ? (
                                <Button asChild variant="outline" size="lg" className="hidden lg:inline-flex">
                                    <Link href={action.href} prefetch>
                                        <Icon iconNode={CircleUser} className="size-5 opacity-80" />
                                        {action.label}
                                    </Link>
                                </Button>
                            ) : (
                                <Button asChild variant="cta" size="lg" className="hidden lg:inline-flex">
                                    <Link href={action.href}>{action.label}</Link>
                                </Button>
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
            </header>
        </>
    );
}

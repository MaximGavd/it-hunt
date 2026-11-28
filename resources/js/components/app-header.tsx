import { Icon } from '@/components/icon';
import { Button } from '@/components/ui/button';
import SettingsPopup from '@/layouts/app/popups-layout/settings';
import { useT } from '@/lib/i18n';
import { type SettingsState } from '@/lib/settings-options';
import { headerAction, headerNav, settingsChipParts, userInitials } from '@/lib/shell-nav';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Globe, Settings } from 'lucide-react';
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
    const [languageCode, currency] = settingsChipParts(settings);

    // SiteHeader board: nav 15/500 #B4B4BE, ghost controls 40 px high with a 9 px radius.
    const navLinkClass =
        'text-text-secondary hover:text-white focus-visible:ring-ring/50 cursor-pointer rounded-sm text-[15px] font-medium transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]';
    const ghostClass =
        'hover:bg-[#1c1c25] hover:border-[#45454f] focus-visible:ring-ring/50 flex h-10 cursor-pointer items-center rounded-[9px] border transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]';

    return (
        <>
            <header className="sticky top-0 z-40 border-b border-[#1f1f28] bg-[rgba(11,11,15,0.82)] backdrop-blur-[14px]">
                <div className="mx-auto flex flex-wrap items-center gap-9 px-6 py-3.5 md:max-w-7xl">
                    {/* The logo is the link's only content, so it needs a name; the brand is never translated (glossary). */}
                    <Link href="/" prefetch aria-label={t('IT-Hunt home')} className="flex items-center">
                        <AppLogoIcon width={152} height={36} aria-hidden="true" />
                    </Link>

                    <nav aria-label={t('Main')} className="hidden flex-wrap items-center gap-7 lg:flex">
                        {nav.map((link) => (
                            <Link key={link.href + link.label} href={link.href} className={navLinkClass}>
                                {link.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="ml-auto flex flex-wrap items-center gap-3">
                        {/* Below lg the labelled chip is hidden; phones reach the same Settings popup through this
                            icon-only button (footer-selectors-spec Q6: mobile changes via the header popup). */}
                        <button
                            type="button"
                            onClick={openSettings}
                            aria-label={t('Settings')}
                            className="hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring/50 flex size-10 cursor-pointer items-center justify-center rounded-[9px] transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px] lg:hidden"
                        >
                            <Icon iconNode={Settings} className="size-5 opacity-80" />
                        </button>

                        <button
                            type="button"
                            onClick={openSettings}
                            aria-label={t('Settings: language and currency')}
                            className={`${ghostClass} hidden gap-2 border-[#262630] bg-transparent px-3.5 text-sm font-medium text-[#c9c9d1] lg:flex`}
                        >
                            <Icon iconNode={Globe} className="size-4" />
                            <span>{languageCode}</span>
                            <span className="text-[#5a5a66]" aria-hidden="true">
                                ·
                            </span>
                            <span>{currency}</span>
                        </button>

                        {action.kind === 'profile' ? (
                            <Link
                                href={action.href}
                                prefetch
                                className={`${ghostClass} text-foreground hidden gap-2.5 border-[#262630] pr-3.5 pl-1.5 text-[15px] font-medium lg:flex`}
                            >
                                <span
                                    aria-hidden="true"
                                    className="text-accent-blue-text flex size-7 items-center justify-center rounded-[7px] bg-[#1f2a44] text-xs font-semibold"
                                >
                                    {userInitials(auth.user?.name)}
                                </span>
                                {action.label}
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className={`${ghostClass} text-foreground hidden border-transparent px-4 text-[15px] font-medium lg:flex`}
                                >
                                    {t('Log in')}
                                </Link>
                                <Button asChild variant="cta" size="lg" className="hidden px-[18px] text-[15px] lg:inline-flex">
                                    <Link href={action.href}>{action.label}</Link>
                                </Button>
                            </>
                        )}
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

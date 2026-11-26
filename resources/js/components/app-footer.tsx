import { Icon } from '@/components/icon';
import { boardChipClass, LanguageSelect, selectSetting } from '@/components/language-select';
import { Select, SelectContent, SelectItem } from '@/components/ui/select';
import { useFormat, useT } from '@/lib/i18n';
import { CURRENCIES, currencyDisplay, currencyLabel, type SettingsState } from '@/lib/settings-options';
import { footerGroups, footerLegal, footerTagline } from '@/lib/shell-nav';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { ChevronUp, Coins } from 'lucide-react';
import AppLogoIcon from './app-logo-icon';

/**
 * Footer (SiteFooter board): brand column with the tagline, three link groups under mono
 * uppercase headings, and a bottom row with the legal line and the language and currency
 * drop-up chips (desktop only). Each chip is a bare Radix Select trigger — the options panel
 * is the shared project dropdown (SelectContent) opening UPWARD, animated, with collision
 * auto-flip. Reads/writes the same single source of truth as the header Settings popup
 * (shared `settings` prop + POST /settings/popup).
 */
export function AppFooter() {
    const { settings } = usePage<{ settings: SettingsState } & Record<string, unknown>>().props;
    const { t } = useT();
    const format = useFormat();

    const chipClass = cn(boardChipClass, 'hidden lg:flex');
    const linkClass =
        'text-[#9a9aa6] hover:text-white focus-visible:ring-ring/50 cursor-pointer rounded-sm transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]';

    return (
        <footer className="text-foreground border-t border-[#1f1f28] bg-[#09090c]">
            <div className="mx-auto flex flex-col gap-12 px-6 pt-14 pb-7 md:max-w-7xl">
                <div className="flex flex-wrap justify-between gap-12">
                    <div className="flex max-w-[360px] flex-[1_1_280px] flex-col gap-4">
                        <Link href="/" prefetch aria-label="IT-Hunt" className="inline-flex items-center self-start">
                            <AppLogoIcon width={152} height={36} aria-hidden="true" />
                        </Link>
                        <p className="m-0 text-[15px] leading-[1.6] text-[#9a9aa6]">{footerTagline(t)}</p>
                    </div>

                    <nav aria-label={t('Footer')} className="grid flex-[2_1_480px] grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-8">
                        {footerGroups(t).map((group) => (
                            <div key={group.title} className="flex flex-col gap-3 text-sm">
                                <span className="font-mono text-xs font-medium tracking-[0.08em] text-[#8b8b96] uppercase">{group.title}</span>
                                {group.links.map((link) => (
                                    <Link key={link.href + link.label} href={link.href} className={linkClass}>
                                        {link.label}
                                    </Link>
                                ))}
                            </div>
                        ))}
                    </nav>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1a1a22] pt-6 text-[13px] text-[#8b8b96]">
                    <span>{footerLegal(format.date(new Date(), { year: 'numeric' }), t)}</span>

                    <div className="flex gap-2">
                        <LanguageSelect board className="hidden lg:flex" />

                        <Select value={settings?.currency ?? 'EUR'} onValueChange={(v) => selectSetting('currency', v)}>
                            <SelectPrimitive.Trigger className={chipClass} aria-label={t('Currency')}>
                                <Icon iconNode={Coins} className="size-[15px]" />
                                <span>{currencyDisplay(settings?.currency)}</span>
                                <Icon iconNode={ChevronUp} className="size-3" strokeWidth={2.5} />
                            </SelectPrimitive.Trigger>
                            <SelectContent side="top">
                                {CURRENCIES.map((c) => (
                                    <SelectItem key={c.code} value={c.code}>
                                        ({c.symbol}) {currencyLabel(c.code, t)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>
        </footer>
    );
}

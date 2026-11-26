import { Icon } from '@/components/icon';
import { LanguageSelect, selectSetting, settingsChipClass } from '@/components/language-select';
import { Select, SelectContent, SelectItem } from '@/components/ui/select';
import { useFormat, useT } from '@/lib/i18n';
import { CURRENCIES, currencyDisplay, currencyLabel, type SettingsState } from '@/lib/settings-options';
import { footerGroups } from '@/lib/shell-nav';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Coins } from 'lucide-react';
import AppLogoIcon from './app-logo-icon';

/**
 * Footer: brand column, three link groups, and a bottom row with the language and
 * currency drop-up chips (desktop only). Each chip is a bare Radix Select trigger —
 * the options panel is the shared project dropdown (SelectContent) opening UPWARD,
 * animated, with collision auto-flip. Reads/writes the same single source of
 * truth as the header Settings popup (shared `settings` prop + POST /settings/popup).
 */
export function AppFooter() {
    const { settings } = usePage<{ settings: SettingsState } & Record<string, unknown>>().props;
    const { t } = useT();
    const format = useFormat();

    const chipClass = cn(settingsChipClass, 'hidden lg:flex');
    const linkClass =
        'text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 cursor-pointer rounded-sm text-sm transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]';

    return (
        <>
            <footer className="border-sidebar-border/60 border-t">
                <div className="mx-auto px-4 py-10 md:max-w-7xl">
                    <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-4">
                        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
                            <Link href="/" prefetch aria-label="IT-Hunt" className="inline-flex items-center">
                                <AppLogoIcon />
                            </Link>
                        </div>

                        {footerGroups(t).map((group) => (
                            <nav key={group.title} aria-label={group.title}>
                                <h2 className="mb-3 text-sm font-semibold">{group.title}</h2>
                                <ul className="space-y-2">
                                    {group.links.map((link) => (
                                        <li key={link.href + link.label}>
                                            <Link href={link.href} className={linkClass}>
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                        ))}
                    </div>

                    <div className="border-sidebar-border/60 mt-10 flex items-center border-t pt-6">
                        <span className="text-muted-foreground text-sm">© ITHunt {format.date(new Date(), { year: 'numeric' })}</span>

                        <div className="ml-auto flex items-center space-x-2">
                            <div className="relative flex items-center space-x-1">
                                <LanguageSelect className="hidden lg:flex" />

                                <Select value={settings?.currency ?? 'EUR'} onValueChange={(v) => selectSetting('currency', v)}>
                                    <SelectPrimitive.Trigger className={chipClass} aria-label={t('Currency')}>
                                        <span className="mr-2">{currencyDisplay(settings?.currency)}</span>
                                        <Icon iconNode={Coins} className="size-5 opacity-80" />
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
                </div>
            </footer>
        </>
    );
}

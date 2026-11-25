import { Icon } from '@/components/icon';
import { LanguageSelect, selectSetting, settingsChipClass } from '@/components/language-select';
import { Select, SelectContent, SelectItem } from '@/components/ui/select';
import { useFormat, useT } from '@/lib/i18n';
import { CURRENCIES, currencyDisplay, currencyLabel, type SettingsState } from '@/lib/settings-options';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Coins } from 'lucide-react';
import AppLogoIcon from './app-logo-icon';

/**
 * Footer: original chip look (label + Globe/Coins icon) with drop-up selection
 * added (footer-selectors spec). Each chip is a bare Radix Select trigger — the
 * options panel is the shared project dropdown (SelectContent) opening UPWARD,
 * animated, with collision auto-flip. Reads/writes the same single source of
 * truth as the header Settings popup (shared `settings` prop + POST /settings/popup).
 */
export function AppFooter() {
    const { settings } = usePage<{ settings: SettingsState } & Record<string, unknown>>().props;
    const { t } = useT();
    const format = useFormat();

    const chipClass = cn(settingsChipClass, 'hidden lg:flex');

    return (
        <>
            <div className="border-sidebar-border/80 border-t">
                <div className="mx-auto flex h-16 items-center px-4 md:max-w-7xl">
                    <Link href="/" prefetch className="flex items-center space-x-2">
                        <AppLogoIcon />
                        <span>© ITHunt {format.date(new Date(), { year: 'numeric' })}</span>
                    </Link>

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
        </>
    );
}

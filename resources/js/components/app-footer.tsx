import { Icon } from '@/components/icon';
import { Select, SelectContent, SelectItem } from '@/components/ui/select';
import { CURRENCIES, LANGUAGES, currencyDisplay, languageLabel, type SettingsState } from '@/lib/settings-options';
import { Link, router, usePage } from '@inertiajs/react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Coins, Globe } from 'lucide-react';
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

    const select = (group: 'language' | 'currency', value: string) => {
        router.post('/settings/popup', { group, value }, { preserveScroll: true, preserveState: true });
    };

    const chipClass =
        'hidden lg:flex items-center cursor-pointer rounded-sm py-1 px-2 transition-colors duration-200 ease-in-out hover:bg-accent hover:text-accent-foreground';

    return (
        <>
            <div className="border-sidebar-border/80 border-t">
                <div className="mx-auto flex h-16 items-center px-4 md:max-w-7xl">
                    <Link href="/" prefetch className="flex items-center space-x-2">
                        <AppLogoIcon />
                        <span>© ITHunt {new Date().getFullYear()}</span>
                    </Link>

                    <div className="ml-auto flex items-center space-x-2">
                        <div className="relative flex items-center space-x-1">
                            <Select value={settings?.language ?? 'en'} onValueChange={(v) => select('language', v)}>
                                <SelectPrimitive.Trigger className={chipClass} aria-label="Language">
                                    <span className="mr-2">{languageLabel(settings?.language)}</span>
                                    <Icon iconNode={Globe} className="size-5 opacity-80" />
                                </SelectPrimitive.Trigger>
                                <SelectContent side="top">
                                    {LANGUAGES.map((l) => (
                                        <SelectItem key={l.code} value={l.code}>
                                            {l.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select value={settings?.currency ?? 'EUR'} onValueChange={(v) => select('currency', v)}>
                                <SelectPrimitive.Trigger className={chipClass} aria-label="Currency">
                                    <span className="mr-2">{currencyDisplay(settings?.currency)}</span>
                                    <Icon iconNode={Coins} className="size-5 opacity-80" />
                                </SelectPrimitive.Trigger>
                                <SelectContent side="top">
                                    {CURRENCIES.map((c) => (
                                        <SelectItem key={c.code} value={c.code}>
                                            ({c.symbol}) {c.label}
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

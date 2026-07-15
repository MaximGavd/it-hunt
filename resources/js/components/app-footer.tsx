import { Icon } from '@/components/icon';
import SimpleSelect from '@/components/simple-select';
import { CURRENCIES, LANGUAGES, currencyDisplay, type SettingsState } from '@/lib/settings-options';
import { Link, router, usePage } from '@inertiajs/react';
import { Coins, Globe } from 'lucide-react';
import AppLogoIcon from './app-logo-icon';

/**
 * Footer (header-footer-spec §3 + footer-selectors spec): language & currency
 * are directly changeable via two DROP-UP selectors that literally reuse the
 * Jobs-page filter dropdown (SimpleSelect, side="top"). Reads/writes the same
 * single source of truth as the header Settings popup (shared Inertia
 * `settings` prop + POST /settings/popup). Defaults English / EUR.
 */
export function AppFooter() {
    const { settings } = usePage<{ settings: SettingsState } & Record<string, unknown>>().props;

    const select = (group: 'language' | 'currency', value: string) => {
        if (value === '') return; // selectors always have a concrete value
        router.post('/settings/popup', { group, value }, { preserveScroll: true, preserveState: true });
    };

    return (
        <>
            <div className="border-sidebar-border/80 border-t">
                <div className="mx-auto flex h-16 items-center px-4 md:max-w-7xl">
                    <Link href="/" prefetch className="flex items-center space-x-2">
                        <AppLogoIcon />
                        <span className="hidden sm:inline">© ITHunt {new Date().getFullYear()}</span>
                    </Link>

                    <div className="ml-auto flex items-center gap-2">
                        <div className="flex items-center gap-1.5">
                            <Icon iconNode={Globe} className="size-5 opacity-80" aria-hidden />
                            <SimpleSelect
                                ariaLabel="Language"
                                side="top"
                                className="h-8 w-[120px]"
                                value={settings?.language ?? 'en'}
                                onChange={(v) => select('language', v)}
                                options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))}
                            />
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Icon iconNode={Coins} className="size-5 opacity-80" aria-hidden />
                            <SimpleSelect
                                ariaLabel="Currency"
                                side="top"
                                className="h-8 w-[110px]"
                                value={settings?.currency ?? 'EUR'}
                                onChange={(v) => select('currency', v)}
                                options={CURRENCIES.map((c) => ({ value: c.code, label: currencyDisplay(c.code) }))}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

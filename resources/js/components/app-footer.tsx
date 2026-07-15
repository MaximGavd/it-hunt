import { Icon } from '@/components/icon';
import { currencyDisplay, languageLabel, type SettingsState } from '@/lib/settings-options';
import { Link, usePage } from '@inertiajs/react';
import { Coins, Globe } from 'lucide-react';
import AppLogoIcon from './app-logo-icon';

/**
 * Footer (header-footer-spec §3): reads the shared Inertia `settings` prop
 * directly — the SAME single source of truth as the settings popup, so popup
 * changes reflect here immediately without a reload. Defaults (English / EUR)
 * come from the server-side share. Display chips are not interactive.
 * The old `Currency` icon was replaced with `Coins` (Q6).
 */
export function AppFooter() {
    const { settings } = usePage<{ settings: SettingsState } & Record<string, unknown>>().props;

    return (
        <>
            <div className="border-sidebar-border/80 border-t">
                <div className="mx-auto flex h-16 items-center px-4 md:max-w-7xl">
                    <Link href="/" prefetch className="flex items-center space-x-2">
                        <AppLogoIcon />
                        <span>© ITHunt {new Date().getFullYear()}</span>
                    </Link>

                    <div className="ml-auto flex items-center space-x-2">
                        <div className="hidden items-center py-1 px-2 lg:flex" aria-label="Selected language">
                            <span className="mr-2">{languageLabel(settings?.language)}</span>
                            <Icon iconNode={Globe} className="size-5 opacity-80" />
                        </div>
                        <div className="hidden items-center py-1 px-2 lg:flex" aria-label="Selected currency">
                            <span className="mr-2">{currencyDisplay(settings?.currency)}</span>
                            <Icon iconNode={Coins} className="size-5 opacity-80" />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

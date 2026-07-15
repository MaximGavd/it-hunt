import { Icon } from '@/components/icon';
import SettingsPopup from '@/layouts/app/popups-layout/settings';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { CircleUser, Settings } from 'lucide-react';
import { useState } from 'react';
import AppLogoIcon from './app-logo-icon';

export function AppHeader() {
    const { auth } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);

    const itemClass =
        'hidden lg:flex items-center cursor-pointer rounded-sm py-1 px-2 transition-colors duration-200 ease-in-out hover:bg-accent hover:text-accent-foreground';

    return (
        <>
            <div className="border-sidebar-border/80 border-b">
                <div className="mx-auto flex h-16 items-center px-4 md:max-w-7xl">
                    <Link href="/" prefetch className="flex items-center space-x-2">
                        <AppLogoIcon />
                    </Link>

                    <div className="ml-auto flex items-center space-x-2">
                        <div className="relative flex items-center space-x-1">
                            <button type="button" onClick={() => setOpen(true)} className={itemClass}>
                                <span className="mr-2">Settings</span>
                                <Icon iconNode={Settings} className="size-5 opacity-80" />
                            </button>

                            {/* Join us (guest) XOR Profile (authenticated) — never both (header-footer-spec §2.1). */}
                            {auth.user ? (
                                <Link href="/dashboard" prefetch className={itemClass}>
                                    <span className="mr-2">Profile</span>
                                    <Icon iconNode={CircleUser} className="size-5 opacity-80" />
                                </Link>
                            ) : (
                                <Link href="/login" className={itemClass}>
                                    <span className="mr-2">Join us</span>
                                    <Icon iconNode={CircleUser} className="size-5 opacity-80" />
                                </Link>
                            )}
                        </div>
                    </div>

                    <SettingsPopup open={open} onClose={() => setOpen(false)} />
                </div>
            </div>
        </>
    );
}

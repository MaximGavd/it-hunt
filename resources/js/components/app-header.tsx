import { Icon } from '@/components/icon';
import { Link } from '@inertiajs/react';
import { CircleUser, Settings } from 'lucide-react';
import AppLogoIcon from './app-logo-icon';
import SettingsPopup from '@/layouts/app/popups-layout/settings';
import { useState } from 'react';

export function AppHeader() {

    const [open , setOpen] = useState(false);

    const openPopup = () => {
        setOpen(true);
    }

    return (
        <>
            <div className="border-sidebar-border/80 border-b">
                <div className="mx-auto flex h-16 items-center px-4 md:max-w-7xl">

                    <Link href="/" prefetch className="flex items-center space-x-2">
                        <AppLogoIcon />
                    </Link>

                    <div className="ml-auto flex items-center space-x-2">
                        <div className="relative flex items-center space-x-1">
                            <div onClick={openPopup} className="hidden lg:flex items-center cursor-pointer rounded-sm duration-300 py-1 px-2 hover hover:bg-accent hover:text-accent-foreground hover:duration-300">
                                <span className="mr-2">Settings</span>
                                <Icon iconNode={Settings} className="size-5 opacity-80 group-hover:opacity-100" />
                            </div>
                            <div className="hidden lg:flex items-center cursor-pointer rounded-sm duration-300 py-1 px-2 hover hover:bg-accent hover:text-accent-foreground hover:duration-300">
                                <span className="mr-2">Join</span>
                                <Icon iconNode={CircleUser} className="size-5 opacity-80 group-hover:opacity-100" />
                            </div>
                        </div>
                    </div>
                    <SettingsPopup isOpen={open} />
                </div>
            </div>
        </>
    );
}

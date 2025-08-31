import { Icon } from '@/components/icon';
import { Link, usePage } from '@inertiajs/react';
import { Currency , Globe } from 'lucide-react';
import AppLogoIcon from './app-logo-icon';
import { useState } from 'react';

export function AppFooter() {
    
    const {settings} = usePage().props;
    const [values , setValues] = useState([
        {
            id: 0,
            active: settings.language,
            icon: Globe,
        },
        {
            id: 1,
            active: settings.currency,
            icon: Currency,
        }
    ])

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
                            {values.map(item => {
                                return (
                                    <div className="hidden lg:flex items-center rounded-sm duration-300 py-1 px-2 hover hover:bg-accent hover:text-accent-foreground hover:duration-300">
                                        <span className="mr-2">{item.active}</span>
                                        <Icon iconNode={item.icon} className="size-5 opacity-80 group-hover:opacity-100" />
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                </div>
            </div>
        </>
    );
}

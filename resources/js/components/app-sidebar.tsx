import { LanguageSelect } from '@/components/language-select';
import { NavMain, SIDEBAR_ITEM_CLASS } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { useT } from '@/lib/i18n';
import { profileStrengthPercent, sidebarGroups } from '@/lib/shell-nav';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { SlidersHorizontal } from 'lucide-react';
import AppLogo from './app-logo';

interface AppSidebarProps {
    /** Profile completeness, 0 to 100. The card renders only when this is a number; falls back to the shared `profileStrength` prop. */
    profileStrength?: number;
}

/**
 * Dashboard sidebar (spec 008, fitted to the AppSidebar board in spec 024): #0E0E13 panel with
 * 20/14 px padding and 24 px between blocks; logo, role navigation, then at the foot the profile
 * strength card (candidates), the Settings item and the user block.
 */
export function AppSidebar({ profileStrength }: AppSidebarProps) {
    const { auth, profileStrength: sharedStrength } = usePage<SharedData>().props;
    const { t } = useT();

    const role = (auth.user as unknown as { role?: string })?.role;
    const groups = sidebarGroups(role, t);
    // The server shares the percent for candidates only (spec 016 T005); an explicit prop wins.
    const strength = profileStrengthPercent(profileStrength ?? sharedStrength);

    return (
        <Sidebar collapsible="icon" variant="inset" className="[&>[data-sidebar=sidebar]]:bg-[#0e0e13]">
            <SidebarHeader className="gap-0 p-0 px-3.5 pt-5 pb-6">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild className="h-auto px-2.5 py-1 hover:bg-transparent">
                            {/* Logo targets the homepage, not the dashboard. Collapsed, AppLogo shows the cross mark only. */}
                            <Link href="/" prefetch aria-label={t('IT-Hunt home')}>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="gap-0 px-3.5">
                <NavMain groups={groups} />
            </SidebarContent>

            <SidebarFooter className="gap-3 p-0 px-3.5 pb-5">
                {strength !== null && (
                    <Link
                        href="/profile"
                        prefetch
                        className="flex flex-col gap-2.5 rounded-xl border border-[#23232c] bg-[#15151c] p-3.5 transition-colors duration-200 ease-in-out group-data-[collapsible=icon]:hidden hover:border-[#45454f]"
                    >
                        <span className="flex justify-between text-[13px]">
                            <span className="text-[#c9c9d1]">{t('Profile strength')}</span>
                            <span className="font-mono">{strength}%</span>
                        </span>
                        <span
                            role="progressbar"
                            aria-label={t('Profile strength')}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={strength}
                            className="block h-1.5 overflow-hidden rounded-[3px] bg-[#262630]"
                        >
                            <span className="bg-accent-blue block h-full" style={{ width: `${strength}%` }} />
                        </span>
                        {/* Static board copy: the app does not know which profile field is missing (conflicts.md C10). */}
                        {strength < 100 && <span className="text-xs text-[#9a9aa6]">{t('Add a portfolio link for sharper matches')}</span>}
                    </Link>
                )}
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton asChild tooltip={{ children: t('Settings') }} className={SIDEBAR_ITEM_CLASS}>
                            <Link href={route('profile.edit')} prefetch>
                                <SlidersHorizontal />
                                <span>{t('Settings')}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                {/* Language only (spec 005 FR-441): the same live-switch drop-up as the footer and auth pages.
                    Not on the board, kept so the dashboard can still switch language. Hidden in the icon-only
                    state, where a labelled chip does not fit; expand the sidebar to use it. */}
                <div className="px-3 group-data-[collapsible=icon]:hidden">
                    <LanguageSelect className="text-muted-foreground flex w-full justify-between text-sm" />
                </div>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}

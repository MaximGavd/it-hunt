import { LanguageSelect } from '@/components/language-select';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { useT } from '@/lib/i18n';
import { profileStrengthPercent, sidebarGroups } from '@/lib/shell-nav';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import AppLogo from './app-logo';

interface AppSidebarProps {
    /** Profile completeness, 0 to 100. The card renders only when this is a number; falls back to the shared `profileStrength` prop. */
    profileStrength?: number;
}

export function AppSidebar({ profileStrength }: AppSidebarProps) {
    const { auth, profileStrength: sharedStrength } = usePage<SharedData>().props;
    const { t } = useT();

    const role = (auth.user as unknown as { role?: string })?.role;
    const groups = sidebarGroups(role, t);
    // The server shares the percent for candidates only (spec 016 T005); an explicit prop wins.
    const strength = profileStrengthPercent(profileStrength ?? sharedStrength);

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            {/* Logo targets the homepage, not the dashboard. Collapsed, AppLogo shows the cross mark only. */}
                            <Link href="/" prefetch aria-label="IT-Hunt">
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain groups={groups} />
            </SidebarContent>

            <SidebarFooter>
                {strength !== null && (
                    <div className="border-sidebar-border bg-background/60 mx-2 rounded-lg border p-3 group-data-[collapsible=icon]:hidden">
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                            <span className="text-foreground font-medium">{t('Profile strength')}</span>
                            <span className="num text-muted-foreground text-xs">{strength}%</span>
                        </div>
                        <div
                            role="progressbar"
                            aria-label={t('Profile strength')}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={strength}
                            className="bg-border mt-2 h-1.5 w-full overflow-hidden rounded-full"
                        >
                            <div className="bg-brand h-full rounded-full" style={{ width: `${strength}%` }} />
                        </div>
                    </div>
                )}
                {/* Language only (spec 005 FR-441): the same live-switch drop-up as the footer and auth pages.
                    Hidden in the icon-only state, where a labelled chip does not fit; expand the sidebar to use it. */}
                <div className="px-2 group-data-[collapsible=icon]:hidden">
                    <LanguageSelect className="text-muted-foreground flex w-full justify-between text-sm" />
                </div>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}

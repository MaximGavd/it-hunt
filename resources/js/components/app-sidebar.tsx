import { LanguageSelect } from '@/components/language-select';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { useT } from '@/lib/i18n';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Briefcase, Building2, FileText, LayoutGrid, MessageSquareText, Search, UserRound } from 'lucide-react';
import AppLogo from './app-logo';

export function AppSidebar() {
    const { auth } = usePage<SharedData>().props;
    const { t } = useT();

    const candidateNavItems: NavItem[] = [
        { title: t('Browse jobs'), href: '/jobs', icon: Search },
        { title: t('My profile'), href: '/profile', icon: UserRound },
        { title: t('My applications'), href: '/applications', icon: FileText },
    ];

    const employerNavItems: NavItem[] = [
        { title: t('Vacancies'), href: '/employer/vacancies', icon: Briefcase },
        { title: t('Company'), href: '/employer/company', icon: Building2 },
        { title: t('Response templates'), href: '/employer/templates', icon: MessageSquareText },
    ];
    const role = (auth.user as unknown as { role?: string })?.role ?? 'candidate';

    const roleItems = role === 'candidate' ? candidateNavItems : role === 'admin' ? [...employerNavItems, ...candidateNavItems] : employerNavItems;

    const mainNavItems: NavItem[] = [{ title: t('Dashboard'), href: '/dashboard', icon: LayoutGrid }, ...roleItems];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            {/* Logo targets the homepage, not the dashboard. */}
                            <Link href="/" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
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

import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Briefcase, Building2, FileText, LayoutGrid, MessageSquareText, Search, UserRound } from 'lucide-react';
import AppLogo from './app-logo';

const candidateNavItems: NavItem[] = [
    { title: 'Browse jobs', href: '/jobs', icon: Search },
    { title: 'My profile', href: '/profile', icon: UserRound },
    { title: 'My applications', href: '/applications', icon: FileText },
];

const employerNavItems: NavItem[] = [
    { title: 'Vacancies', href: '/employer/vacancies', icon: Briefcase },
    { title: 'Company', href: '/employer/company', icon: Building2 },
    { title: 'Response templates', href: '/employer/templates', icon: MessageSquareText },
];

export function AppSidebar() {
    const { auth } = usePage<SharedData>().props;
    const role = (auth.user as unknown as { role?: string })?.role ?? 'candidate';

    const roleItems = role === 'candidate' ? candidateNavItems : role === 'admin' ? [...employerNavItems, ...candidateNavItems] : employerNavItems;

    const mainNavItems: NavItem[] = [{ title: 'Dashboard', href: '/dashboard', icon: LayoutGrid }, ...roleItems];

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
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}

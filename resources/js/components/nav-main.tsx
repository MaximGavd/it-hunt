import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { isNavActive, type SidebarGroupDef, type SidebarIcon } from '@/lib/shell-nav';
import { Link, usePage } from '@inertiajs/react';
import { Briefcase, Building2, FileText, LayoutGrid, MessageSquareText, Search, UserRound, type LucideIcon } from 'lucide-react';

const ICONS: Record<SidebarIcon, LucideIcon> = {
    dashboard: LayoutGrid,
    search: Search,
    profile: UserRound,
    applications: FileText,
    vacancies: Briefcase,
    company: Building2,
    templates: MessageSquareText,
};

/**
 * Dashboard navigation (spec 008 phase 2): one labelled group per role list, 42 px items and a
 * brand-red bar on the active one. Item colours change on hover and never move (design-rules §2.2).
 */
export function NavMain({ groups = [] }: { groups: SidebarGroupDef[] }) {
    const page = usePage();

    return (
        <>
            {groups.map((group) => (
                <SidebarGroup key={group.label} className="px-2 py-1">
                    <SidebarGroupLabel className="text-muted-foreground px-3 text-xs font-medium tracking-wide uppercase">
                        {group.label}
                    </SidebarGroupLabel>
                    <SidebarMenu>
                        {group.items.map((item) => {
                            const Icon = ICONS[item.icon];
                            const active = isNavActive(item.href, page.url);

                            return (
                                <SidebarMenuItem key={item.href}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={active}
                                        tooltip={{ children: item.title }}
                                        className="data-[active=true]:before:bg-brand relative h-[42px] cursor-pointer gap-3 px-3 transition-colors duration-200 ease-in-out before:absolute before:top-2 before:bottom-2 before:left-0 before:w-[3px] before:rounded-full before:bg-transparent before:content-[''] group-data-[collapsible=icon]:before:hidden"
                                    >
                                        <Link href={item.href} prefetch aria-current={active ? 'page' : undefined}>
                                            <Icon />
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}

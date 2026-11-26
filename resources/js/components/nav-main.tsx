import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { useT } from '@/lib/i18n';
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
 * Item look shared with the Settings link (AppSidebar board): 42 px high, 9 px radius, 14/500 text,
 * colour and background change on hover and never move (design-rules §2.2). `overflow-visible`
 * lets the active bar sit 14 px outside the item, on the sidebar edge.
 */
export const SIDEBAR_ITEM_CLASS =
    'text-text-secondary relative h-[42px] cursor-pointer gap-3 overflow-visible rounded-[9px] px-3 text-sm font-medium transition-colors duration-200 ease-in-out hover:bg-[#191920] hover:text-white data-[active=true]:bg-[#1c1c25] data-[active=true]:text-white [&>svg]:size-[18px]';

/**
 * Dashboard navigation (spec 008 phase 2, fitted to the AppSidebar board in spec 024): one labelled
 * group per role list, 42 px items and a brand-red bar on the active one. The board's "2 new" and
 * "12 new" badges are not drawn: no unread counts reach the page (hunt/redesign/conflicts.md C10).
 */
export function NavMain({ groups = [] }: { groups: SidebarGroupDef[] }) {
    const page = usePage();
    const { t } = useT();

    return (
        <nav aria-label={t('Dashboard')} className="flex flex-col gap-4">
            {groups.map((group) => (
                <SidebarGroup key={group.label} className="p-0">
                    <SidebarGroupLabel className="h-auto px-3 pb-2 font-mono text-[11px] font-medium tracking-[0.08em] text-[#8b8b96] uppercase">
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
                                        className={`${SIDEBAR_ITEM_CLASS} data-[active=true]:before:bg-brand before:absolute before:top-[11px] before:-left-3.5 before:h-5 before:w-[3px] before:rounded-r-[3px] before:bg-transparent before:content-[''] group-data-[collapsible=icon]:before:hidden`}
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
        </nav>
    );
}

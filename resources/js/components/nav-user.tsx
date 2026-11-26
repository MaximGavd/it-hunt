import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import { useIsMobile } from '@/hooks/use-mobile';
import { useT } from '@/lib/i18n';
import { sidebarAvatarTone, sidebarRoleLabel } from '@/lib/shell-nav';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { ChevronsUpDown } from 'lucide-react';

/**
 * User block at the foot of the sidebar (AppSidebar board): a hairline above, a 32 px rounded-square
 * avatar with initials (blue for candidates, warm for employer-side accounts), the name at 13/500 and
 * the role at 12 px muted. It stays the trigger of the account menu, which holds Settings and Log out.
 * The board shows "HR · <company>" for employers; the company name does not reach the page, so the
 * line reads "HR" (hunt/redesign/conflicts.md C10).
 */
export function NavUser() {
    const { auth } = usePage<SharedData>().props;
    const { state } = useSidebar();
    const isMobile = useIsMobile();
    const getInitials = useInitials();
    const { t } = useT();

    const role = (auth.user as unknown as { role?: string })?.role;
    const tone = sidebarAvatarTone(role) === 'candidate' ? 'bg-[#1f2a44] text-accent-blue-text' : 'bg-[#3a2420] text-[#ffb199]';

    return (
        <SidebarMenu className="border-t border-[#1f1f28]">
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton
                            size="lg"
                            className="data-[state=open]:bg-sidebar-accent group mt-1 h-auto gap-2.5 rounded-[9px] px-3 py-2.5 group-data-[collapsible=icon]:mt-1 group-data-[collapsible=icon]:p-0!"
                        >
                            <Avatar className="size-8 overflow-hidden rounded-lg">
                                <AvatarImage src={auth.user.avatar} alt={auth.user.name} />
                                <AvatarFallback className={`rounded-lg text-xs font-semibold ${tone}`}>{getInitials(auth.user.name)}</AvatarFallback>
                            </Avatar>
                            <div className="flex min-w-0 flex-1 flex-col gap-px text-left">
                                <span className="truncate text-[13px] font-medium">{auth.user.name}</span>
                                <span className="truncate text-xs text-[#8b8b96]">{sidebarRoleLabel(role, t)}</span>
                            </div>
                            <ChevronsUpDown className="ml-auto size-4 text-[#8b8b96]" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                        align="end"
                        side={isMobile ? 'bottom' : state === 'collapsed' ? 'left' : 'bottom'}
                    >
                        <UserMenuContent user={auth.user} />
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}

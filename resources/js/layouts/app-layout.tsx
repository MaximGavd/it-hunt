import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import { type BreadcrumbItem } from '@/types';
import { type ReactNode } from 'react';

interface AppLayoutProps {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    /** Extra controls at the right end of the top bar. */
    headerActions?: ReactNode;
}

export default ({ children, breadcrumbs, headerActions, ...props }: AppLayoutProps) => (
    <AppLayoutTemplate breadcrumbs={breadcrumbs} headerActions={headerActions} {...props}>
        {children}
    </AppLayoutTemplate>
);

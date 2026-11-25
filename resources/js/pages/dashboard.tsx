import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { useT } from '@/lib/i18n';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { Briefcase, Building2, FileText, MessageSquareText, Search, UserRound } from 'lucide-react';

interface HubLink {
    href: string;
    title: string;
    description: string;
    icon: typeof Search;
}

export default function Dashboard() {
    const { auth } = usePage<SharedData & { auth: { user: { name: string; role?: string } } }>().props;
    const role = (auth.user as { role?: string }).role ?? 'candidate';
    const { t } = useT();

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: t('Dashboard'),
            href: '/dashboard',
        },
    ];

    const candidateLinks: HubLink[] = [
        { href: '/jobs', title: t('Browse jobs'), description: t('Search IT vacancies across Moldova'), icon: Search },
        { href: '/profile', title: t('My profile'), description: t('Skills and preferences that power your matching'), icon: UserRound },
        { href: '/applications', title: t('My applications'), description: t('Track statuses and employer updates'), icon: FileText },
    ];

    const employerLinks: HubLink[] = [
        { href: '/employer/vacancies', title: t('Vacancies'), description: t('Post, publish and manage your openings'), icon: Briefcase },
        { href: '/employer/company', title: t('Company profile'), description: t('Your company page and verification'), icon: Building2 },
        { href: '/employer/templates', title: t('Response templates'), description: t('One-click candidate messages'), icon: MessageSquareText },
    ];

    const links = role === 'candidate' ? candidateLinks : role === 'admin' ? [...employerLinks, ...candidateLinks] : employerLinks;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Dashboard')} />
            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <HeadingSmall title={t('Welcome back, :name!', { name: auth.user.name })} description={t('Where do you want to go?')} />

                <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                    {links.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="group hover:border-foreground/50 hover:text-foreground rounded-xl border p-5 shadow-xs transition-colors duration-200 ease-in-out"
                        >
                            <link.icon
                                className="text-muted-foreground group-hover:text-foreground size-6 transition-colors duration-200 ease-in-out"
                                aria-hidden
                            />
                            <h2 className="mt-3 font-semibold">{link.title}</h2>
                            <p className="text-muted-foreground mt-1 text-sm">{link.description}</p>
                        </Link>
                    ))}
                </div>

                {role === 'candidate' && (
                    <div>
                        <Button asChild variant="cta" size="lg">
                            <Link href="/jobs">{t('Find your next job')}</Link>
                        </Button>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

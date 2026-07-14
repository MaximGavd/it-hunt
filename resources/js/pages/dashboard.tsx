import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { Briefcase, Building2, FileText, MessageSquareText, Search, UserRound } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

interface HubLink {
    href: string;
    title: string;
    description: string;
    icon: typeof Search;
}

export default function Dashboard() {
    const { auth } = usePage<SharedData & { auth: { user: { name: string; role?: string } } }>().props;
    const role = (auth.user as { role?: string }).role ?? 'candidate';

    const candidateLinks: HubLink[] = [
        { href: '/jobs', title: 'Browse jobs', description: 'Search IT vacancies across Moldova', icon: Search },
        { href: '/profile', title: 'My profile', description: 'Skills and preferences that power your matching', icon: UserRound },
        { href: '/applications', title: 'My applications', description: 'Track statuses and employer updates', icon: FileText },
    ];

    const employerLinks: HubLink[] = [
        { href: '/employer/vacancies', title: 'Vacancies', description: 'Post, publish and manage your openings', icon: Briefcase },
        { href: '/employer/company', title: 'Company profile', description: 'Your company page and verification', icon: Building2 },
        { href: '/employer/templates', title: 'Response templates', description: 'One-click candidate messages', icon: MessageSquareText },
    ];

    const links = role === 'candidate' ? candidateLinks : role === 'admin' ? [...employerLinks, ...candidateLinks] : employerLinks;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <HeadingSmall title={`Welcome back, ${auth.user.name}!`} description="Where do you want to go?" />

                <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                    {links.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="group rounded-xl border p-5 shadow-xs transition-[transform,box-shadow] duration-[var(--duration-fast)] hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                        >
                            <link.icon className="size-6 text-muted-foreground" aria-hidden />
                            <h2 className="mt-3 font-semibold group-hover:underline">{link.title}</h2>
                            <p className="mt-1 text-sm text-muted-foreground">{link.description}</p>
                        </Link>
                    ))}
                </div>

                {role === 'candidate' && (
                    <div>
                        <Button asChild variant="cta" size="lg">
                            <Link href="/jobs">Find your next job</Link>
                        </Button>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

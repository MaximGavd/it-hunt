import MatchRing from '@/components/match-ring';
import StatTile from '@/components/stat-tile';
import { Button } from '@/components/ui/button';
import { VacancySalary } from '@/components/vacancy-salary';
import AppLayout from '@/layouts/app-layout';
import { activeApplications, firstName, relativeTime, stageSegments, totalApplications, type ApplicationCounts } from '@/lib/dashboard';
import { useT } from '@/lib/i18n';
import { formatTag, stageLabel, vacancyTagLabel } from '@/lib/labels';
import { type SalaryOriginal } from '@/lib/use-display-salary';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { Briefcase, Building2, FileText, MessageSquareText, Search, UserRound } from 'lucide-react';
import { useMemo } from 'react';

interface HubLink {
    href: string;
    title: string;
    description: string;
    icon: typeof Search;
}

interface TopMatch {
    id: number;
    slug: string | null;
    title: string;
    company: { name: string | null; slug: string | null };
    seniority: string | null;
    work_type: string | null;
    location: string | null;
    salary: SalaryOriginal | null;
    match: { score: number | null; category: string | null; reason: string | null; is_ai: boolean };
}

interface UpdateRow {
    id: number;
    type: string;
    data: { vacancy?: string; company?: string; message?: string } | null;
    read_at: string | null;
    created_at: string;
}

interface DashboardProps {
    hasProfile?: boolean;
    topMatches?: TopMatch[];
    applicationCounts?: ApplicationCounts;
    updates?: UpdateRow[];
}

const stageBarColor: Record<string, string> = {
    applied: 'bg-accent-blue',
    screening: 'bg-match-potential',
    interview: 'bg-match-strong',
    offer: 'bg-match-excellent',
    hired: 'bg-success',
    rejected: 'bg-destructive',
};

const cardClass = 'bg-card text-card-foreground rounded-xl border p-5';
const linkCardClass =
    'group bg-card hover:border-foreground/50 hover:text-foreground rounded-xl border p-5 shadow-xs transition-colors duration-200 ease-in-out';

function HubCards({ links }: { links: HubLink[] }) {
    return (
        <div className="grid auto-rows-min gap-4 md:grid-cols-3">
            {links.map((link) => (
                <Link key={link.href} href={link.href} className={linkCardClass}>
                    <link.icon
                        className="text-muted-foreground group-hover:text-foreground size-6 transition-colors duration-200 ease-in-out"
                        aria-hidden
                    />
                    <h3 className="mt-3 font-semibold">{link.title}</h3>
                    <p className="text-muted-foreground mt-1 text-sm">{link.description}</p>
                </Link>
            ))}
        </div>
    );
}

export default function Dashboard({ hasProfile = false, topMatches = [], applicationCounts = {}, updates = [] }: DashboardProps) {
    const { auth } = usePage<SharedData & { auth: { user: { name: string; role?: string } } }>().props;
    const role = (auth.user as { role?: string }).role ?? 'candidate';
    const { t, locale } = useT();
    // Stable across a render so relative times do not disagree within one pass.
    const now = useMemo(() => new Date(), []);

    const breadcrumbs: BreadcrumbItem[] = [{ title: t('Dashboard'), href: '/dashboard' }];

    const candidateLinks: HubLink[] = [
        { href: '/jobs', title: t('Browse jobs'), description: t('Search IT vacancies across Moldova'), icon: Search },
        { href: '/applications', title: t('My applications'), description: t('Track statuses and employer updates'), icon: FileText },
        { href: '/profile', title: t('My profile'), description: t('Skills and preferences that power your matching'), icon: UserRound },
    ];

    const employerLinks: HubLink[] = [
        { href: '/employer/vacancies', title: t('Vacancies'), description: t('Post, publish and manage your openings'), icon: Briefcase },
        { href: '/employer/company', title: t('Company profile'), description: t('Your company page and verification'), icon: Building2 },
        { href: '/employer/templates', title: t('Response templates'), description: t('One-click candidate messages'), icon: MessageSquareText },
    ];

    if (role !== 'candidate') {
        const links = role === 'admin' ? [...employerLinks, ...candidateLinks] : employerLinks;

        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title={t('Dashboard')} />
                <div className="flex h-full flex-1 flex-col gap-6 p-4">
                    <div>
                        <h1 className="text-2xl font-semibold">{t('Welcome back, :name!', { name: firstName(auth.user.name) || auth.user.name })}</h1>
                        <p className="text-text-secondary mt-1 text-sm">{t('Where do you want to go?')}</p>
                    </div>
                    <HubCards links={links} />
                </div>
            </AppLayout>
        );
    }

    const total = totalApplications(applicationCounts);
    const active = activeApplications(applicationCounts);
    const segments = stageSegments(applicationCounts);
    const name = firstName(auth.user.name) || auth.user.name;

    const summary = !hasProfile
        ? t('Your skills and preferences power job matching and your personalized feed')
        : total === 0
          ? t('No applications yet.')
          : t('Track the status of every job you applied to');

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Dashboard')} />
            <div className="flex h-full flex-1 flex-col gap-6 p-4">
                <div>
                    <h1 className="text-2xl font-semibold">{t('Welcome back, :name!', { name })}</h1>
                    <p className="text-text-secondary mt-1 text-sm">{summary}</p>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <section aria-labelledby="top-matches-heading" className="space-y-3 lg:col-span-2">
                        <h2 id="top-matches-heading" className="text-lg font-semibold">
                            {t('Top matches today')}
                        </h2>

                        {!hasProfile ? (
                            <div className={cn(cardClass, 'flex flex-col items-start gap-3')}>
                                <p className="font-medium">{t('Candidate profile')}</p>
                                <p className="text-text-secondary text-sm">
                                    {t('Your skills and preferences power job matching and your personalized feed')}
                                </p>
                                <Button asChild variant="cta">
                                    <Link href="/profile">{t('Update profile')}</Link>
                                </Button>
                            </div>
                        ) : topMatches.length === 0 ? (
                            <div className={cardClass}>
                                <Link href="/jobs" className="inline-block text-sm underline underline-offset-4">
                                    {t('Browse jobs')}
                                </Link>
                            </div>
                        ) : (
                            <ul className="grid gap-3">
                                {topMatches.map((job) => {
                                    const tags = [job.seniority, job.work_type]
                                        .filter(Boolean)
                                        .map((tag) => vacancyTagLabel(tag, t) || formatTag(tag));

                                    return (
                                        <li key={job.id}>
                                            <Link href={`/jobs/${job.slug}`} className={cn(linkCardClass, 'flex items-start gap-4')}>
                                                <MatchRing
                                                    score={job.match.score}
                                                    category={job.match.category}
                                                    aiScored={job.match.is_ai}
                                                    size={48}
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="font-semibold">{job.title}</h3>
                                                    <p className="text-text-secondary text-sm">
                                                        {[job.company.name, ...tags, job.location].filter(Boolean).join(' · ')}
                                                    </p>
                                                    {job.match.reason && <p className="text-muted-foreground mt-1 text-sm">{job.match.reason}</p>}
                                                </div>
                                                <VacancySalary original={job.salary} variant="compact" />
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                    <div className="space-y-6">
                        <section aria-labelledby="my-applications-heading" className="space-y-3">
                            <h2 id="my-applications-heading" className="text-lg font-semibold">
                                {t('My applications')}
                            </h2>
                            <div className={cn(cardClass, 'space-y-4')}>
                                <StatTile label={t('Active')} value={active} className="border-0 p-0" />
                                {total === 0 ? (
                                    <p className="text-text-secondary text-sm">{t('No applications yet.')}</p>
                                ) : (
                                    <>
                                        <div
                                            role="img"
                                            aria-label={segments.map((s) => `${stageLabel(s.stage, t)}: ${s.count}`).join(', ')}
                                            className="bg-border flex h-2 w-full overflow-hidden rounded-full"
                                        >
                                            {segments.map((s) => (
                                                <span key={s.stage} className={stageBarColor[s.stage]} style={{ width: `${s.percent}%` }} />
                                            ))}
                                        </div>
                                        <ul className="grid gap-1.5 text-sm">
                                            {segments.map((s) => (
                                                <li key={s.stage} className="flex items-center justify-between gap-2">
                                                    <span className="flex items-center gap-2">
                                                        <span aria-hidden className={cn('size-2 rounded-full', stageBarColor[s.stage])} />
                                                        {stageLabel(s.stage, t)}
                                                    </span>
                                                    <span className="num font-medium">{s.count}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}
                                <Link href="/applications" className="inline-block text-sm underline underline-offset-4">
                                    {t('My applications')}
                                </Link>
                            </div>
                        </section>

                        <section aria-labelledby="updates-heading" className="space-y-3">
                            <h2 id="updates-heading" className="text-lg font-semibold">
                                {t('Updates')}
                            </h2>
                            {updates.length === 0 ? (
                                <p className={cn(cardClass, 'text-text-secondary text-sm')}>{t('Messages from employers')}</p>
                            ) : (
                                <ul className="grid gap-3">
                                    {updates.map((update) => (
                                        <li key={update.id} className={cardClass}>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="inline-flex w-fit items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap">
                                                    {t('Message')}
                                                </span>
                                                <time dateTime={update.created_at} className="text-text-secondary text-xs">
                                                    {relativeTime(update.created_at, now, locale)}
                                                </time>
                                            </div>
                                            <p className="mt-2 text-sm font-medium">
                                                {[update.data?.vacancy, update.data?.company].filter(Boolean).join(' — ')}
                                            </p>
                                            {update.data?.message && (
                                                <p className="text-muted-foreground mt-1 line-clamp-2 text-sm whitespace-pre-line">
                                                    {update.data.message}
                                                </p>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    </div>
                </div>

                <section aria-labelledby="go-heading" className="space-y-3">
                    <h2 id="go-heading" className="text-lg font-semibold">
                        {t('Where do you want to go?')}
                    </h2>
                    <HubCards links={candidateLinks} />
                </section>
            </div>
        </AppLayout>
    );
}

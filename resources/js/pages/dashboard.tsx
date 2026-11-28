import AppLogoMark from '@/components/app-logo-mark';
import MatchRing from '@/components/match-ring';
import NotificationsBell from '@/components/notifications-bell';
import { Button } from '@/components/ui/button';
import { VacancySalary } from '@/components/vacancy-salary';
import AppLayout from '@/layouts/app-layout';
import {
    activeApplications,
    dashboardGreeting,
    firstName,
    relativeTime,
    stageSegments,
    totalApplications,
    updateChip,
    type ApplicationCounts,
    type UpdateChip,
} from '@/lib/dashboard';
import { companyTone } from '@/lib/home-content';
import { useT } from '@/lib/i18n';
import { formatTag, stageLabel, vacancyTagLabel } from '@/lib/labels';
import { companyInitials } from '@/lib/search-filters';
import { type SalaryOriginal } from '@/lib/use-display-salary';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { Briefcase, Building2, FileCheck, MessageSquareText, Search, User } from 'lucide-react';
import { useMemo } from 'react';

interface HubLink {
    href: string;
    title: string;
    description: string;
    icon: typeof Search;
    /** Tint of the icon tile: background and icon colour. */
    tone: { background: string; color: string };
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

/** The board draws applied, screening and interview as grey, blue and green; the later stages keep the match scale. */
const stageBarColor: Record<string, string> = {
    applied: 'bg-[#45454f]',
    screening: 'bg-accent-blue',
    interview: 'bg-[#2dd4a4]',
    offer: 'bg-match-strong',
    hired: 'bg-success',
    rejected: 'bg-destructive',
};

const chipClass: Record<UpdateChip['tone'], string> = {
    success: 'bg-[rgba(45,212,164,0.12)] text-[#2dd4a4]',
    info: 'bg-[rgba(62,130,255,0.14)] text-[#8db5ff]',
    destructive: 'bg-[rgba(251,61,70,0.12)] text-[#ff8a90]',
};

const TONE_RED = { background: 'rgba(251,61,70,0.12)', color: '#FB3D46' };
const TONE_BLUE = { background: 'rgba(62,130,255,0.14)', color: '#8DB5FF' };
const TONE_GREEN = { background: 'rgba(45,212,164,0.12)', color: '#2DD4A4' };

const panelClass = 'flex flex-col rounded-[18px] border border-[#23232c] bg-[#131319] p-6';
const rowClass = 'rounded-xl bg-[#0f0f14] text-foreground transition-colors duration-200 ease-in-out hover:bg-[#1a1a22]';
const headingClass = 'font-display text-lg font-semibold';
const boardLinkClass = 'text-sm text-[#8db5ff] transition-colors duration-200 ease-in-out hover:text-[#b9d1ff]';

function HubCards({ links }: { links: HubLink[] }) {
    return (
        <div className="grid [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))] gap-4">
            {links.map((link) => (
                <Link
                    key={link.href}
                    href={link.href}
                    className="text-foreground flex flex-col gap-3.5 rounded-2xl border border-[#23232c] bg-[#131319] p-[22px] transition-colors duration-200 ease-in-out hover:border-[#4a4a57]"
                >
                    <span className="flex size-10 items-center justify-center rounded-[10px]" style={link.tone}>
                        <link.icon className="size-5" strokeWidth={2} aria-hidden />
                    </span>
                    <span className="flex flex-col gap-1">
                        <span className="font-display text-[17px] font-semibold">{link.title}</span>
                        <span className="text-text-secondary text-sm">{link.description}</span>
                    </span>
                </Link>
            ))}
        </div>
    );
}

function TopMatchRow({ job }: { job: TopMatch }) {
    const tone = companyTone(job.company.name);
    const { t } = useT();
    // Board order: company, work type, seniority.
    const tags = [job.work_type, job.seniority].filter(Boolean).map((tag) => vacancyTagLabel(tag, t) || formatTag(tag));
    const meta = [job.company.name, ...tags, job.location].filter(Boolean).join(' · ');

    return (
        <Link href={`/jobs/${job.slug}`} className={cn(rowClass, 'flex items-center gap-3.5 p-3')}>
            <span
                aria-hidden
                className="font-display flex size-10 shrink-0 items-center justify-center rounded-[10px] text-sm font-semibold"
                style={{ backgroundColor: tone.background, color: tone.color }}
            >
                {companyInitials(job.company.name)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-medium">{job.title}</span>
                <span className="text-text-secondary text-[13px]">{meta}</span>
            </span>
            <VacancySalary original={job.salary} variant="row" />
            <MatchRing score={job.match.score} category={job.match.category} aiScored={job.match.is_ai} size={44} valueClassName="text-[13px]" />
        </Link>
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
        { href: '/jobs', title: t('Browse jobs'), description: t('Search IT vacancies across Moldova'), icon: Search, tone: TONE_RED },
        {
            href: '/applications',
            title: t('My applications'),
            description: t('Track statuses and employer updates'),
            icon: FileCheck,
            tone: TONE_BLUE,
        },
        {
            href: '/profile',
            title: t('My profile'),
            description: t('Skills and preferences that power your matching'),
            icon: User,
            tone: TONE_GREEN,
        },
    ];

    const employerLinks: HubLink[] = [
        {
            href: '/employer/vacancies',
            title: t('Vacancies'),
            description: t('Post, publish and manage your openings'),
            icon: Briefcase,
            tone: TONE_RED,
        },
        {
            href: '/employer/company',
            title: t('Company profile'),
            description: t('Your company page and verification'),
            icon: Building2,
            tone: TONE_BLUE,
        },
        {
            href: '/employer/templates',
            title: t('Response templates'),
            description: t('One-click candidate messages'),
            icon: MessageSquareText,
            tone: TONE_GREEN,
        },
    ];

    const pageClass = 'flex w-full max-w-[1180px] flex-1 flex-col gap-7 px-6 py-[50px] md:px-10';
    const h1Class = 'font-display text-4xl font-semibold tracking-[-0.025em]';

    if (role !== 'candidate') {
        const links = role === 'admin' ? [...employerLinks, ...candidateLinks] : employerLinks;

        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title={t('Dashboard')} />
                <div className={pageClass}>
                    <div className="flex flex-col gap-2">
                        <h1 className={h1Class}>{t('Welcome back, :name!', { name: firstName(auth.user.name) || auth.user.name })}</h1>
                        <p className="text-text-secondary text-base">{t('Where do you want to go?')}</p>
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
        <AppLayout breadcrumbs={breadcrumbs} headerActions={<NotificationsBell messageCount={updates.length} />}>
            <Head title={t('Dashboard')} />
            <div className={pageClass}>
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-col gap-2">
                        <h1 className={h1Class}>{dashboardGreeting(now.getHours(), name, t)}</h1>
                        <p className="text-text-secondary text-base">{summary}</p>
                    </div>
                    <Button asChild variant="cta" className="h-12 rounded-[10px] px-[22px] text-base">
                        <Link href="/jobs">{t('Browse jobs')}</Link>
                    </Button>
                </div>

                <div className="flex flex-wrap gap-5">
                    <section aria-labelledby="top-matches-heading" className={cn(panelClass, 'flex-[2_1_520px] gap-3.5')}>
                        <div className="flex items-center justify-between">
                            <h2 id="top-matches-heading" className={cn(headingClass, 'flex items-center gap-2.5')}>
                                <AppLogoMark className="h-[19px] w-4" aria-hidden />
                                {t('Top matches today')}
                            </h2>
                            <Link href="/jobs" className={boardLinkClass}>
                                {t('See all')}
                            </Link>
                        </div>

                        {!hasProfile ? (
                            <div className={cn(rowClass, 'flex flex-col items-start gap-3 p-4')}>
                                <p className="font-medium">{t('Candidate profile')}</p>
                                <p className="text-text-secondary text-sm">
                                    {t('Your skills and preferences power job matching and your personalized feed')}
                                </p>
                                <Button asChild variant="cta">
                                    <Link href="/profile">{t('Update profile')}</Link>
                                </Button>
                            </div>
                        ) : topMatches.length === 0 ? (
                            <div className={cn(rowClass, 'p-4')}>
                                <Link href="/jobs" className={boardLinkClass}>
                                    {t('Browse jobs')}
                                </Link>
                            </div>
                        ) : (
                            <ul className="flex flex-col gap-3.5">
                                {topMatches.map((job) => (
                                    <li key={job.id}>
                                        <TopMatchRow job={job} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section aria-labelledby="my-applications-heading" className={cn(panelClass, 'flex-[1_1_300px] gap-[18px]')}>
                        <div className="flex items-center justify-between">
                            <h2 id="my-applications-heading" className={headingClass}>
                                {t('My applications')}
                            </h2>
                            <Link href="/applications" className={boardLinkClass}>
                                {t('Open')}
                            </Link>
                        </div>
                        <div className="flex items-baseline gap-2.5">
                            <span className="font-display text-[44px] leading-none font-semibold tracking-[-0.03em]">{active}</span>
                            <span className="text-text-secondary text-sm">{t('active')}</span>
                        </div>
                        {total === 0 ? (
                            <p className="text-text-secondary text-sm">{t('No applications yet.')}</p>
                        ) : (
                            <>
                                <div
                                    role="img"
                                    aria-label={segments.map((s) => `${stageLabel(s.stage, t)}: ${s.count}`).join(', ')}
                                    className="flex h-2 gap-1"
                                >
                                    {segments.map((s) => (
                                        <span key={s.stage} className={cn('rounded-[4px]', stageBarColor[s.stage])} style={{ flex: s.count }} />
                                    ))}
                                </div>
                                <ul className="flex flex-col gap-2.5 text-sm">
                                    {segments.map((s) => (
                                        <li key={s.stage} className="flex items-center gap-2.5">
                                            <span aria-hidden className={cn('size-2.5 rounded-[3px]', stageBarColor[s.stage])} />
                                            <span className="flex-1 text-[#c9c9d1]">{stageLabel(s.stage, t)}</span>
                                            <span className="num">{s.count}</span>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </section>
                </div>

                <section aria-labelledby="updates-heading" className={cn(panelClass, 'gap-3')}>
                    <div className="flex items-center justify-between">
                        <h2 id="updates-heading" className={headingClass}>
                            {t('Updates')}
                        </h2>
                        <span className="text-muted-foreground text-[13px]">{t('Messages from employers')}</span>
                    </div>
                    {updates.length === 0 ? (
                        <p className={cn(rowClass, 'text-text-secondary p-3.5 text-sm')}>{t('No messages yet.')}</p>
                    ) : (
                        updates.map((update) => {
                            const chip = updateChip(update.type, t);

                            return (
                                <Link key={update.id} href="/applications" className={cn(rowClass, 'flex flex-wrap items-center gap-3.5 p-3.5')}>
                                    {update.read_at === null && <span aria-hidden className="size-2 rounded-full bg-[#fb3d46]" />}
                                    <span
                                        className={cn(
                                            'inline-flex h-6 items-center rounded-md px-2 text-xs font-semibold whitespace-nowrap',
                                            chipClass[chip.tone],
                                        )}
                                    >
                                        {chip.label}
                                    </span>
                                    <span className="flex min-w-[260px] flex-[1_1_260px] flex-col gap-0.5 text-sm text-[#c9c9d1]">
                                        <span>
                                            <strong className="text-foreground font-medium">{update.data?.company}</strong>
                                            {update.data?.vacancy ? ` · ${update.data.vacancy}` : ''}
                                        </span>
                                        {update.data?.message && (
                                            <span className="text-muted-foreground line-clamp-2 whitespace-pre-line">{update.data.message}</span>
                                        )}
                                    </span>
                                    <time dateTime={update.created_at} className="text-muted-foreground text-[13px]">
                                        {relativeTime(update.created_at, now, locale)}
                                    </time>
                                </Link>
                            );
                        })
                    )}
                </section>

                <section aria-labelledby="go-heading" className="flex flex-col gap-3.5">
                    <h2 id="go-heading" className={headingClass}>
                        {t('Where do you want to go?')}
                    </h2>
                    <HubCards links={candidateLinks} />
                </section>
            </div>
        </AppLayout>
    );
}

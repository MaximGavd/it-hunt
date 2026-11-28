import SegmentedControl from '@/components/segmented-control';
import StepTrack from '@/components/step-track';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { applicationEmptyLabel, applicationTabCounts, filterApplications, initials, stageChipTone, type ApplicationTab } from '@/lib/applications';
import { relativeTime } from '@/lib/dashboard';
import { companyTone } from '@/lib/home-content';
import { useFormat, useT } from '@/lib/i18n';
import { applicationNotificationLabel, categoryColor, categoryForScore, stageLabel } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { useMemo, useState } from 'react';

interface ApplicationRow {
    id: number;
    stage: string;
    applied_at: string | null;
    /** The candidate's own stored match score; null until scored. */
    ai_match_score: number | null;
    vacancy: { slug: string | null; title: string | null; status: string | null; company: string | null };
}

interface NotificationRow {
    id: number;
    type: string;
    data: { vacancy?: string; company?: string; message?: string; stage?: string } | null;
    read_at: string | null;
    created_at: string;
}

const pageClass = 'flex w-full max-w-[1180px] flex-1 flex-col gap-7 px-6 py-[50px] md:px-10';
const panelClass = 'flex flex-col gap-4 rounded-[18px] border border-[#23232c] bg-[#131319] p-6';

/** The chip beside an employer message: the green "Interview" invitation, the muted "Rejected"; a plain message has none. */
const messageChip: Record<string, { background: string; color: string }> = {
    'application.invite': { background: 'rgba(45,212,164,0.12)', color: '#2dd4a4' },
    'application.reject': { background: '#1c1c25', color: '#9a9aa6' },
};

export default function Applications({ applications, notifications }: { applications: ApplicationRow[]; notifications: NotificationRow[] }) {
    const { t, locale } = useT();
    const format = useFormat();
    // Stable across a render so relative times do not disagree within one pass.
    const now = useMemo(() => new Date(), []);
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('Dashboard'), href: '/dashboard' },
        { title: t('My applications'), href: '/applications' },
    ];

    const [tab, setTab] = useState<ApplicationTab>('active');
    const counts = applicationTabCounts(applications);
    const visible = filterApplications(applications, tab);

    // `applied_at` is a calendar date (YYYY-MM-DD), so it is read as UTC to never shift a day. The board writes "18 Nov".
    const appliedOn = (date: string | null) => (date ? format.date(date, { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '');

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('My applications')} />
            <div className={pageClass}>
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-col gap-2">
                        <h1 className="font-display text-4xl font-semibold tracking-[-0.025em]">{t('My applications')}</h1>
                        <p className="text-base text-[#9a9aa6]">{t('Track the status of every job you applied to.')}</p>
                    </div>

                    {applications.length > 0 && (
                        <SegmentedControl
                            variant="quiet"
                            aria-label={t('Filter')}
                            value={tab}
                            onChange={setTab}
                            options={[
                                { value: 'active', label: `${t('Active')} · ${counts.active}` },
                                { value: 'closed', label: `${t('Closed')} · ${counts.closed}` },
                            ]}
                        />
                    )}
                </div>

                <div className="flex flex-wrap items-start gap-6">
                    <section aria-label={t('Applications')} className="flex min-w-0 flex-[999_1_560px] flex-col gap-3">
                        {applications.length === 0 && (
                            <div data-slot="applications-empty" className={cn(panelClass, 'items-center p-10 text-center')}>
                                <p className="font-medium">{applicationEmptyLabel(applications.length, tab, t)}</p>
                                <Button asChild variant="cta" className="h-12 rounded-[10px] px-[22px] text-base">
                                    <Link href="/jobs">{t('Browse jobs')}</Link>
                                </Button>
                            </div>
                        )}

                        {applications.length > 0 && visible.length === 0 && (
                            <p className="text-sm text-[#9a9aa6]">{applicationEmptyLabel(applications.length, tab, t)}</p>
                        )}

                        {visible.map((a) => {
                            const replacements = { company: a.vacancy.company ?? '', date: appliedOn(a.applied_at) };
                            const score = a.ai_match_score;
                            const tone = companyTone(a.vacancy.company);
                            const chip = stageChipTone(a.stage);

                            return (
                                <Link
                                    key={a.id}
                                    href={`/jobs/${a.vacancy.slug}`}
                                    data-slot="application-card"
                                    className="text-foreground flex flex-col gap-[18px] rounded-2xl border border-[#23232c] bg-[#131319] p-[22px] transition-colors duration-200 ease-in-out hover:border-[#4a4a57]"
                                >
                                    <div className="flex flex-wrap items-center gap-3.5">
                                        <span
                                            aria-hidden="true"
                                            className="font-display flex size-11 shrink-0 items-center justify-center rounded-[10px] text-[15px] font-semibold"
                                            style={{ backgroundColor: tone.background, color: tone.color }}
                                        >
                                            {initials(a.vacancy.company)}
                                        </span>
                                        <span className="flex min-w-0 flex-[1_1_240px] flex-col gap-0.5">
                                            <span className="font-display text-[17px] font-semibold">{a.vacancy.title}</span>
                                            <span className="text-[13px] text-[#9a9aa6]">
                                                {a.vacancy.status === 'closed'
                                                    ? t(':company · Applied :date · vacancy closed', replacements)
                                                    : t(':company · Applied :date', replacements)}
                                            </span>
                                        </span>
                                        {score !== null && score !== undefined && (
                                            <span
                                                data-slot="application-match"
                                                className="font-mono text-[13px] font-semibold"
                                                style={{ color: categoryColor(categoryForScore(score)) }}
                                            >
                                                {t(':score% match', { score: String(Math.round(score)) })}
                                            </span>
                                        )}
                                        <span
                                            className="inline-flex h-[26px] items-center rounded-md px-2.5 text-xs font-semibold"
                                            style={{ backgroundColor: chip.background, color: chip.color }}
                                        >
                                            {stageLabel(a.stage, t)}
                                        </span>
                                    </div>
                                    <StepTrack stage={a.stage} />
                                </Link>
                            );
                        })}
                    </section>

                    {notifications.length > 0 && (
                        <aside
                            aria-labelledby="employer-messages-heading"
                            data-slot="employer-messages"
                            className={cn(panelClass, 'min-w-0 flex-[1_1_320px]')}
                        >
                            <div className="flex items-center justify-between">
                                <h2 id="employer-messages-heading" className="font-display text-lg font-semibold">
                                    {t('Messages from employers')}
                                </h2>
                                <span className="inline-flex h-[22px] items-center rounded-md bg-[#fb3d46] px-2 font-mono text-xs font-semibold">
                                    {notifications.length}
                                </span>
                            </div>

                            {notifications.map((n) => {
                                const unread = n.read_at === null;
                                const company = n.data?.company ?? '';
                                const tag =
                                    messageChip[n.type] ??
                                    (n.type === 'application.advance' || n.type === 'application.request_info'
                                        ? { background: '#1c1c25', color: '#c9c9d1' }
                                        : undefined);
                                const title =
                                    n.type === 'application.invite'
                                        ? [t('Invite to interview'), n.data?.vacancy].filter(Boolean).join(' — ')
                                        : (n.data?.vacancy ?? '');
                                const avatar = companyTone(company || null);

                                return (
                                    <article
                                        key={n.id}
                                        data-slot="employer-message"
                                        className={cn(
                                            'flex flex-col rounded-[14px] border bg-[#0f0f14]',
                                            unread ? 'gap-3 border-[#2a2a34] p-[18px]' : 'gap-2 border-[#1f1f28] px-[18px] py-4',
                                        )}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <span
                                                aria-hidden="true"
                                                className="font-display flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold"
                                                style={{ backgroundColor: avatar.background, color: avatar.color }}
                                            >
                                                {initials(company)}
                                            </span>
                                            <span className="flex min-w-0 flex-1 flex-col gap-px">
                                                <span className="text-sm font-medium">{company}</span>
                                                <time dateTime={n.created_at} className="text-xs text-[#8b8b96]">
                                                    {relativeTime(n.created_at, now, locale)}
                                                </time>
                                            </span>
                                            {tag && (
                                                <span
                                                    className="inline-flex h-[22px] items-center rounded-md px-2 text-[11px] font-semibold"
                                                    style={{ backgroundColor: tag.background, color: tag.color }}
                                                >
                                                    {applicationNotificationLabel(n.type, n.data?.stage, t)}
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="text-[15px] font-semibold">{title}</h3>
                                        {n.data?.message && (
                                            <p
                                                className={cn(
                                                    'text-sm whitespace-pre-line',
                                                    unread ? 'leading-[1.6] text-[#c9c9d1]' : 'text-[#9a9aa6]',
                                                )}
                                            >
                                                {n.data.message}
                                            </p>
                                        )}
                                    </article>
                                );
                            })}
                        </aside>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

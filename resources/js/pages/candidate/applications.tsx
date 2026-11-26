import HeadingSmall from '@/components/heading-small';
import SegmentedControl from '@/components/segmented-control';
import StepTrack from '@/components/step-track';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { applicationTabCounts, filterApplications, initials, type ApplicationTab } from '@/lib/applications';
import { relativeTime } from '@/lib/dashboard';
import { useFormat, useT } from '@/lib/i18n';
import { categoryColor, categoryForScore, messageTypeLabel, stageLabel } from '@/lib/labels';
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
    data: { vacancy?: string; company?: string; message?: string } | null;
    read_at: string | null;
    created_at: string;
}

const stageVariant = (stage: string): 'default' | 'secondary' | 'destructive' | 'outline' => {
    if (stage === 'rejected') return 'destructive';
    if (stage === 'hired' || stage === 'offer') return 'default';
    return 'secondary';
};

export default function Applications({ applications, notifications }: { applications: ApplicationRow[]; notifications: NotificationRow[] }) {
    const { t, locale } = useT();
    const format = useFormat();
    // Stable across a render so relative times do not disagree within one pass.
    const now = useMemo(() => new Date(), []);
    const breadcrumbs: BreadcrumbItem[] = [{ title: t('My applications'), href: '/applications' }];

    const [tab, setTab] = useState<ApplicationTab>('active');
    const counts = applicationTabCounts(applications);
    const visible = filterApplications(applications, tab);

    // `applied_at` is a calendar date (YYYY-MM-DD), so it is read as UTC to never shift a day.
    const appliedOn = (date: string | null) => (date ? format.date(date, { dateStyle: 'medium', timeZone: 'UTC' }) : '');

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('My applications')} />
            <div className={`grid max-w-5xl gap-8 px-4 py-6 ${notifications.length > 0 ? 'lg:grid-cols-[minmax(0,1fr)_20rem]' : 'max-w-3xl'}`}>
                <section aria-label={t('My applications')} className="space-y-4">
                    <HeadingSmall title={t('My applications')} description={t('Track the status of every job you applied to')} />

                    {applications.length === 0 && (
                        <div data-slot="applications-empty" className="bg-card flex flex-col items-center gap-4 rounded-xl border p-10 text-center">
                            <p className="font-medium">{t('No applications yet.')}</p>
                            <Button asChild>
                                <Link href="/jobs">{t('Browse jobs')}</Link>
                            </Button>
                        </div>
                    )}

                    {applications.length > 0 && (
                        <SegmentedControl
                            aria-label={t('My applications')}
                            value={tab}
                            onChange={setTab}
                            options={[
                                { value: 'active', label: `${t('Active')} (${counts.active})` },
                                { value: 'closed', label: `${t('Closed')} (${counts.closed})` },
                            ]}
                        />
                    )}

                    {applications.length > 0 && visible.length === 0 && <p className="text-text-secondary text-sm">{t('No applications yet.')}</p>}

                    <ul className="grid gap-3">
                        {visible.map((a) => {
                            const replacements = { company: a.vacancy.company ?? '', date: appliedOn(a.applied_at) };
                            const score = a.ai_match_score;

                            return (
                                <li key={a.id} data-slot="application-card" className="bg-card text-card-foreground space-y-4 rounded-xl border p-4">
                                    <div className="flex items-start gap-3">
                                        <span
                                            aria-hidden="true"
                                            className="bg-field border-input text-text-secondary flex size-10 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold"
                                        >
                                            {initials(a.vacancy.company)}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <Link href={`/jobs/${a.vacancy.slug}`} className="font-medium hover:underline">
                                                {a.vacancy.title}
                                            </Link>
                                            <p className="text-text-secondary text-sm">
                                                {a.vacancy.status === 'closed'
                                                    ? t(':company · applied :date · vacancy closed', replacements)
                                                    : t(':company · applied :date', replacements)}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                                            {score !== null && score !== undefined && (
                                                <span
                                                    data-slot="application-match"
                                                    className="num text-sm font-semibold"
                                                    style={{ color: categoryColor(categoryForScore(score)) }}
                                                >
                                                    <span className="sr-only">{`${t('AI match score')}: `}</span>
                                                    {`${Math.round(score)}%`}
                                                </span>
                                            )}
                                            <Badge variant={stageVariant(a.stage)}>{stageLabel(a.stage, t)}</Badge>
                                        </div>
                                    </div>
                                    <StepTrack stage={a.stage} />
                                </li>
                            );
                        })}
                    </ul>
                </section>

                {notifications.length > 0 && (
                    <aside aria-labelledby="employer-messages-heading" data-slot="employer-messages" className="space-y-4">
                        <h3 id="employer-messages-heading" className="text-base font-medium">
                            {t('Messages from employers')}
                        </h3>

                        <ul className="grid gap-3">
                            {notifications.map((n) => (
                                <li key={n.id} data-slot="employer-message" className="bg-card text-card-foreground space-y-2 rounded-xl border p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <Badge variant="outline">{messageTypeLabel(n.type, t)}</Badge>
                                        <time dateTime={n.created_at} className="text-text-secondary text-xs">
                                            {relativeTime(n.created_at, now, locale)}
                                        </time>
                                    </div>
                                    <p className="text-sm font-medium">{[n.data?.vacancy, n.data?.company].filter(Boolean).join(' — ')}</p>
                                    {n.data?.message && <p className="text-muted-foreground text-sm whitespace-pre-line">{n.data.message}</p>}
                                </li>
                            ))}
                        </ul>
                    </aside>
                )}
            </div>
        </AppLayout>
    );
}

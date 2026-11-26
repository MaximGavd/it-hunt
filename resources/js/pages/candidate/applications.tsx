import HeadingSmall from '@/components/heading-small';
import SegmentedControl from '@/components/segmented-control';
import StepTrack from '@/components/step-track';
import { Badge } from '@/components/ui/badge';
import AppLayout from '@/layouts/app-layout';
import { applicationTabCounts, filterApplications, initials, type ApplicationTab } from '@/lib/applications';
import { useFormat, useT } from '@/lib/i18n';
import { categoryColor, categoryForScore, stageLabel } from '@/lib/labels';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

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
    const { t } = useT();
    const format = useFormat();
    const breadcrumbs: BreadcrumbItem[] = [{ title: t('My applications'), href: '/applications' }];

    const [tab, setTab] = useState<ApplicationTab>('active');
    const counts = applicationTabCounts(applications);
    const visible = filterApplications(applications, tab);

    // `applied_at` is a calendar date (YYYY-MM-DD), so it is read as UTC to never shift a day.
    const appliedOn = (date: string | null) => (date ? format.date(date, { dateStyle: 'medium', timeZone: 'UTC' }) : '');

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('My applications')} />
            <div className="max-w-3xl space-y-8 px-4 py-6">
                <div className="space-y-4">
                    <HeadingSmall title={t('My applications')} description={t('Track the status of every job you applied to')} />

                    {applications.length === 0 && (
                        <div className="rounded-xl border p-8 text-center">
                            <p className="font-medium">{t('No applications yet.')}</p>
                            <Link href="/jobs" className="mt-2 inline-block text-sm underline underline-offset-4">
                                {t('Browse jobs')}
                            </Link>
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
                </div>

                {notifications.length > 0 && (
                    <div className="space-y-4">
                        <HeadingSmall title={t('Updates')} description={t('Messages from employers')} />
                        <ul className="grid gap-3">
                            {notifications.map((n) => (
                                <li key={n.id} className="rounded-xl border p-4">
                                    <p className="text-sm font-medium">
                                        {n.data?.vacancy} — {n.data?.company}
                                    </p>
                                    {n.data?.message && <p className="text-muted-foreground mt-1 text-sm whitespace-pre-line">{n.data.message}</p>}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

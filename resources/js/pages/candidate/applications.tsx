import HeadingSmall from '@/components/heading-small';
import { Badge } from '@/components/ui/badge';
import AppLayout from '@/layouts/app-layout';
import { useFormat, useT } from '@/lib/i18n';
import { stageLabel } from '@/lib/labels';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';

interface ApplicationRow {
    id: number;
    stage: string;
    applied_at: string | null;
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

                    <ul className="grid gap-3">
                        {applications.map((a) => {
                            const replacements = { company: a.vacancy.company ?? '', date: appliedOn(a.applied_at) };

                            return (
                                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-4">
                                    <div>
                                        <Link href={`/jobs/${a.vacancy.slug}`} className="font-medium hover:underline">
                                            {a.vacancy.title}
                                        </Link>
                                        <p className="text-muted-foreground text-sm">
                                            {a.vacancy.status === 'closed'
                                                ? t(':company · applied :date · vacancy closed', replacements)
                                                : t(':company · applied :date', replacements)}
                                        </p>
                                    </div>
                                    <Badge variant={stageVariant(a.stage)}>{stageLabel(a.stage, t)}</Badge>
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

import HeadingSmall from '@/components/heading-small';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { useFormat, useT } from '@/lib/i18n';
import { vacancyStatusLabel } from '@/lib/labels';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';

interface VacancyRow {
    id: number;
    slug: string;
    title: string;
    status: string;
    seniority: string | null;
    applications_count: number;
    views_count: number;
    published_at: string | null;
}

interface Props {
    company: { name: string; verification_status: string } | null;
    vacancies: VacancyRow[];
}

const statusVariant = (status: string): 'default' | 'secondary' | 'destructive' | 'outline' => {
    if (status === 'published') return 'default';
    if (status === 'closed') return 'destructive';
    return 'secondary';
};

export default function VacanciesIndex({ company, vacancies }: Props) {
    const { t } = useT();
    const format = useFormat();
    const breadcrumbs: BreadcrumbItem[] = [{ title: t('Vacancies'), href: '/employer/vacancies' }];

    const act = (id: number, action: 'publish' | 'close') => {
        router.post(`/employer/vacancies/${id}/${action}`, {}, { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Vacancies')} />
            <div className="max-w-4xl space-y-6 px-4 py-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <HeadingSmall
                        title={t('Vacancies')}
                        description={company ? t('Hiring for :company', { company: company.name }) : t('Create your company first')}
                    />
                    {company ? (
                        <Button asChild variant="cta">
                            <Link href="/employer/vacancies/create">{t('Post a vacancy')}</Link>
                        </Button>
                    ) : (
                        <Button asChild variant="cta">
                            <Link href="/employer/company">{t('Create company')}</Link>
                        </Button>
                    )}
                </div>

                {company && company.verification_status !== 'verified' && (
                    <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                        {t('Publishing is locked until your company is verified by an administrator.')}
                    </p>
                )}

                {vacancies.length === 0 && company && (
                    <div className="rounded-xl border p-8 text-center">
                        <p className="font-medium">{t('No vacancies yet.')}</p>
                        <p className="text-muted-foreground mt-1 text-sm">{t('Post your first vacancy to start receiving applicants.')}</p>
                    </div>
                )}

                <ul className="grid gap-3">
                    {vacancies.map((v) => (
                        <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <Link href={`/jobs/${v.slug}`} className="font-medium hover:underline">
                                        {v.title}
                                    </Link>
                                    <Badge variant={statusVariant(v.status)}>{vacancyStatusLabel(v.status, t)}</Badge>
                                </div>
                                <p className="text-muted-foreground text-sm">
                                    {t(':count applicants', { count: format.number(v.applications_count) })} ·{' '}
                                    {t(':count views', { count: format.number(v.views_count) })}
                                    {v.published_at
                                        ? ` · ${t('published :date', { date: format.date(v.published_at, { dateStyle: 'medium', timeZone: 'UTC' }) })}`
                                        : ''}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button asChild variant="secondary" size="sm">
                                    <Link href={`/employer/vacancies/${v.id}/pipeline`}>
                                        {t('Pipeline (:count)', { count: format.number(v.applications_count) })}
                                    </Link>
                                </Button>
                                <Button asChild variant="outline" size="sm">
                                    <Link href={`/employer/vacancies/${v.id}/edit`}>{t('Edit')}</Link>
                                </Button>
                                {v.status !== 'published' && (
                                    <Button variant="outline" size="sm" onClick={() => act(v.id, 'publish')}>
                                        {t('Publish')}
                                    </Button>
                                )}
                                {v.status === 'published' && (
                                    <Button variant="outline" size="sm" onClick={() => act(v.id, 'close')}>
                                        {t('Close')}
                                    </Button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </AppLayout>
    );
}

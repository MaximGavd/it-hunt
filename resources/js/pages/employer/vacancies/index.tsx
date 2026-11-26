import HeadingSmall from '@/components/heading-small';
import StatTile from '@/components/stat-tile';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { useFormat, useT } from '@/lib/i18n';
import { categoryColor, categoryForScore, vacancyStatusLabel } from '@/lib/labels';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Lock } from 'lucide-react';

interface VacancyRow {
    id: number;
    slug: string;
    title: string;
    status: string;
    seniority: string | null;
    applications_count: number;
    new_count: number;
    top_match: number | null;
    views_count: number;
    published_at: string | null;
}

interface Summary {
    published: number;
    applications: number;
    new_applications: number;
    excellent_matches: number;
    views: number;
}

interface Props {
    company: { name: string; verification_status: string } | null;
    summary: Summary;
    vacancies: VacancyRow[];
}

const statusVariant = (status: string): 'default' | 'secondary' | 'destructive' | 'outline' => {
    if (status === 'published') return 'default';
    if (status === 'closed') return 'destructive';
    return 'secondary';
};

/** Column template shared by the header row and every data row. */
const ROW_GRID = 'grid grid-cols-[minmax(14rem,2fr)_7rem_8rem_6rem_6rem_minmax(16rem,auto)] items-center gap-4 px-4';

export default function VacanciesIndex({ company, summary, vacancies }: Props) {
    const { t } = useT();
    const format = useFormat();
    const breadcrumbs: BreadcrumbItem[] = [{ title: t('Vacancies'), href: '/employer/vacancies' }];
    const locked = company !== null && company.verification_status !== 'verified';

    const act = (id: number, action: 'publish' | 'close') => {
        router.post(`/employer/vacancies/${id}/${action}`, {}, { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Vacancies')} />
            <div className="max-w-6xl space-y-6 px-4 py-6">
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

                {locked && (
                    <p
                        role="status"
                        data-testid="publishing-locked"
                        className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
                    >
                        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <span>{t('Publishing is locked until your company is verified by an administrator.')}</span>
                    </p>
                )}

                {company && (
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <StatTile label={t('Published')} value={format.number(summary.published)} />
                        <StatTile
                            label={t('Applications')}
                            value={format.number(summary.applications)}
                            delta={summary.new_applications > 0 ? t(':count new', { count: format.number(summary.new_applications) }) : undefined}
                            trend="up"
                        />
                        <StatTile label={t('Excellent')} value={format.number(summary.excellent_matches)} />
                        <StatTile label={t('Views')} value={format.number(summary.views)} />
                    </div>
                )}

                {vacancies.length === 0 && company && (
                    <div className="rounded-xl border p-8 text-center">
                        <p className="font-medium">{t('No vacancies yet.')}</p>
                        <p className="text-muted-foreground mt-1 text-sm">{t('Post your first vacancy to start receiving applicants.')}</p>
                    </div>
                )}

                {vacancies.length > 0 && (
                    <div className="overflow-x-auto rounded-xl border">
                        <div role="table" aria-label={t('Vacancies')} className="min-w-[60rem]">
                            <div role="rowgroup">
                                <div role="row" className={`${ROW_GRID} text-text-secondary bg-muted/40 border-b py-2 text-xs font-medium`}>
                                    {/* Header copy reuses existing catalogue keys: the shared translation budget (NFR-400) has no room for new ones. */}
                                    <span role="columnheader">{t('Vacancies')}</span>
                                    <span role="columnheader">{t('Status')}</span>
                                    <span role="columnheader">{t('Applications')}</span>
                                    <span role="columnheader">{t('Best match')}</span>
                                    <span role="columnheader">{t('Views')}</span>
                                    <span role="columnheader" aria-hidden="true" />
                                </div>
                            </div>
                            <div role="rowgroup">
                                {vacancies.map((v) => (
                                    <div key={v.id} role="row" className={`${ROW_GRID} border-b py-3 last:border-b-0`}>
                                        <div role="cell" className="min-w-0">
                                            <Link href={`/jobs/${v.slug}`} className="block truncate font-medium hover:underline">
                                                {v.title}
                                            </Link>
                                            <p className="text-muted-foreground text-xs">
                                                {[
                                                    v.seniority ? v.seniority : null,
                                                    v.published_at
                                                        ? t('published :date', {
                                                              date: format.date(v.published_at, { dateStyle: 'medium', timeZone: 'UTC' }),
                                                          })
                                                        : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                        </div>
                                        <div role="cell">
                                            <Badge variant={statusVariant(v.status)}>{vacancyStatusLabel(v.status, t)}</Badge>
                                        </div>
                                        <div role="cell" className="num text-sm">
                                            {t(':count applicants', { count: format.number(v.applications_count) })}
                                            {v.new_count > 0 && (
                                                <span className="text-success ms-1 text-xs">
                                                    {t(':count new', { count: format.number(v.new_count) })}
                                                </span>
                                            )}
                                        </div>
                                        <div role="cell" className="num text-sm font-medium">
                                            {v.top_match === null ? (
                                                <span className="text-muted-foreground">—</span>
                                            ) : (
                                                <span style={{ color: categoryColor(categoryForScore(v.top_match)) }}>{v.top_match}%</span>
                                            )}
                                        </div>
                                        <div role="cell" className="num text-sm">
                                            {format.number(v.views_count)}
                                        </div>
                                        <div role="cell" className="flex flex-wrap justify-end gap-2">
                                            <Button asChild variant="secondary" size="sm">
                                                <Link href={`/employer/vacancies/${v.id}/pipeline`}>
                                                    {t('Pipeline (:count)', { count: format.number(v.applications_count) })}
                                                </Link>
                                            </Button>
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/employer/vacancies/${v.id}/edit`}>{t('Edit')}</Link>
                                            </Button>
                                            {v.status !== 'published' && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={locked}
                                                    title={
                                                        locked
                                                            ? t('Publishing is locked until your company is verified by an administrator.')
                                                            : undefined
                                                    }
                                                    onClick={() => act(v.id, 'publish')}
                                                >
                                                    {locked && <Lock className="size-3" aria-hidden="true" />}
                                                    {t('Publish')}
                                                </Button>
                                            )}
                                            {v.status === 'published' && (
                                                <Button variant="outline" size="sm" onClick={() => act(v.id, 'close')}>
                                                    {t('Close')}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

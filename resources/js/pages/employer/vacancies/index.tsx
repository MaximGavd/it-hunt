import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { useFormat, useT } from '@/lib/i18n';
import { vacancyStatusLabel, vacancyTagLabel } from '@/lib/labels';
import { useDisplaySalary, type SalaryOriginal } from '@/lib/use-display-salary';
import { countCell, metaLine, rowActions, topMatchColor, vacancyStatusTone } from '@/lib/vacancies-board';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Lock, Plus } from 'lucide-react';
import type { ReactNode } from 'react';

interface VacancyRow {
    id: number;
    slug: string;
    title: string;
    status: string;
    seniority: string | null;
    work_type: string | null;
    salary: { original: SalaryOriginal } | null;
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

const pageClass = 'flex w-full max-w-[1180px] flex-1 flex-col gap-7 px-6 py-[50px] md:px-10';

/** Column template shared by the header row and every data row. */
const ROW_GRID = 'grid grid-cols-[minmax(240px,2.2fr)_120px_120px_100px_80px_minmax(220px,1.5fr)] items-center px-5';

const ctaClass = 'h-12 gap-2.5 rounded-[10px] px-[22px] text-base';
const ghostButton =
    'h-9 rounded-lg border-[#2c2c36] bg-transparent px-3 text-[13px] font-medium text-foreground shadow-none hover:border-[#45454f] hover:bg-[#1c1c25] hover:text-foreground';

function Tile({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div data-slot="stat-tile" className="flex flex-col gap-1.5 rounded-2xl border border-[#23232c] bg-[#131319] p-5">
            <span className="text-[13px] text-[#9a9aa6]">{label}</span>
            <span className="num font-display text-[32px] leading-tight font-semibold">{children}</span>
        </div>
    );
}

/** The line under a title: work type, seniority and the salary range in the display currency. */
function MetaLine({ vacancy }: { vacancy: VacancyRow }) {
    const { t } = useT();
    const salary = useDisplaySalary(vacancy.salary?.original).label;

    return (
        <span className="text-[13px] text-[#9a9aa6]">
            {metaLine([
                vacancy.work_type ? vacancyTagLabel(vacancy.work_type, t) : null,
                vacancy.seniority ? vacancyTagLabel(vacancy.seniority, t) : null,
                salary,
            ])}
        </span>
    );
}

export default function VacanciesIndex({ company, summary, vacancies }: Props) {
    const { t } = useT();
    const format = useFormat();
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('Hiring'), href: '/dashboard' },
        { title: t('Vacancies'), href: '/employer/vacancies' },
    ];
    const locked = company !== null && company.verification_status !== 'verified';

    const act = (id: number, action: 'publish' | 'close') => {
        router.post(`/employer/vacancies/${id}/${action}`, {}, { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Vacancies')} />
            <div className={pageClass}>
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-col gap-2">
                        <h1 className="font-display text-4xl font-semibold tracking-[-0.025em]">{t('Vacancies')}</h1>
                        <p className="text-base text-[#9a9aa6]">
                            {company ? t('Post, publish and manage your openings.') : t('Create your company first')}
                        </p>
                    </div>
                    {company ? (
                        <Button asChild variant="cta" className={ctaClass}>
                            <Link href="/employer/vacancies/create">
                                <Plus className="size-[18px]" strokeWidth={2.5} aria-hidden="true" />
                                {t('Post a vacancy')}
                            </Link>
                        </Button>
                    ) : (
                        <Button asChild variant="cta" className={ctaClass}>
                            <Link href="/employer/company">{t('Create company')}</Link>
                        </Button>
                    )}
                </div>

                {locked && (
                    <div
                        role="status"
                        data-testid="publishing-locked"
                        className="flex flex-wrap items-center gap-3.5 rounded-[14px] border border-[rgba(245,181,68,0.3)] bg-[rgba(245,181,68,0.08)] px-5 py-4"
                    >
                        <Lock className="size-5 shrink-0 text-[#f5b544]" strokeWidth={2} aria-hidden="true" />
                        <span className="flex-[1_1_300px] text-[15px] text-[#e4e4e9]">
                            {t('Publishing is locked until your company is verified by an administrator.')}
                        </span>
                        <Link
                            href="/employer/company"
                            className="text-sm font-medium text-[#8db5ff] transition-colors duration-200 ease-in-out hover:text-[#b9d1ff]"
                        >
                            {t('Check company profile')}
                        </Link>
                    </div>
                )}

                {company && (
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
                        <Tile label={t('Published')}>{format.number(summary.published)}</Tile>
                        <Tile label={t('Applications')}>
                            {format.number(summary.applications)}
                            {summary.new_applications > 0 && (
                                <>
                                    {' '}
                                    <span className="font-sans text-[13px] font-medium text-[#2dd4a4]">
                                        {t(':count new', { count: `+${format.number(summary.new_applications)}` })}
                                    </span>
                                </>
                            )}
                        </Tile>
                        <Tile label={t('Excellent matches')}>{format.number(summary.excellent_matches)}</Tile>
                        <Tile label={t('Views')}>{format.number(summary.views)}</Tile>
                    </div>
                )}

                {vacancies.length === 0 && company && (
                    <div className="rounded-[18px] border border-[#23232c] bg-[#131319] p-10 text-center">
                        <p className="font-medium">{t('No vacancies yet.')}</p>
                        <p className="mt-1 text-sm text-[#9a9aa6]">{t('Post your first vacancy to start receiving applicants.')}</p>
                    </div>
                )}

                {vacancies.length > 0 && (
                    <div className="overflow-x-auto rounded-[18px] border border-[#23232c] bg-[#131319]">
                        <div role="table" aria-label={t('Vacancies')} className="min-w-[880px] text-sm">
                            <div role="rowgroup">
                                <div
                                    role="row"
                                    className={`${ROW_GRID} border-b border-[#23232c] text-xs tracking-[0.06em] text-[#9a9aa6] uppercase`}
                                >
                                    <span role="columnheader" className="py-4">
                                        {t('Vacancy')}
                                    </span>
                                    <span role="columnheader" className="py-4">
                                        {t('Status')}
                                    </span>
                                    <span role="columnheader" className="py-4">
                                        {t('Applicants')}
                                    </span>
                                    <span role="columnheader" className="py-4">
                                        {t('Top match')}
                                    </span>
                                    <span role="columnheader" className="py-4">
                                        {t('Views')}
                                    </span>
                                    <span role="columnheader" className="py-4 text-right">
                                        {t('Actions')}
                                    </span>
                                </div>
                            </div>
                            <div role="rowgroup">
                                {vacancies.map((v) => {
                                    const actions = rowActions(v.status);
                                    const tone = vacancyStatusTone(v.status);

                                    return (
                                        <div
                                            key={v.id}
                                            role="row"
                                            className={`${ROW_GRID} border-b border-[#1c1c24] transition-colors duration-200 ease-in-out last:border-b-0 hover:bg-[#16161d]`}
                                        >
                                            <div role="cell" className="min-w-0 py-[18px] pe-3">
                                                <Link
                                                    href={`/employer/vacancies/${v.id}/pipeline`}
                                                    className="text-foreground flex flex-col gap-1 transition-colors duration-200 ease-in-out hover:text-white"
                                                >
                                                    <span className="font-display truncate text-[15px] font-semibold">{v.title}</span>
                                                    <MetaLine vacancy={v} />
                                                </Link>
                                            </div>
                                            <div role="cell">
                                                <span
                                                    className="inline-flex h-6 items-center gap-1.5 rounded-md px-[9px] text-xs font-semibold"
                                                    style={{ backgroundColor: tone.background, color: tone.color }}
                                                >
                                                    <span
                                                        className="size-1.5 rounded-full"
                                                        style={{ backgroundColor: tone.color }}
                                                        aria-hidden="true"
                                                    />
                                                    {vacancyStatusLabel(v.status, t)}
                                                </span>
                                            </div>
                                            <div role="cell">
                                                <span className="num">{countCell(v.status, v.applications_count, format.number)}</span>
                                                {v.new_count > 0 && (
                                                    <span className="ms-1 text-xs text-[#2dd4a4]">
                                                        {t(':count new', { count: `+${format.number(v.new_count)}` })}
                                                    </span>
                                                )}
                                            </div>
                                            <div role="cell" className="num" style={{ color: topMatchColor(v.status, v.top_match) }}>
                                                {v.top_match === null ? '—' : `${v.top_match}%`}
                                            </div>
                                            <div role="cell" className="num text-[#c9c9d1]">
                                                {countCell(v.status, v.views_count, format.number)}
                                            </div>
                                            <div role="cell" className="flex justify-end gap-1.5">
                                                {actions.pipeline && (
                                                    <Button asChild variant="outline" className={ghostButton}>
                                                        <Link href={`/employer/vacancies/${v.id}/pipeline`}>{t('Pipeline')}</Link>
                                                    </Button>
                                                )}
                                                <Button asChild variant="outline" className={ghostButton}>
                                                    <Link href={`/employer/vacancies/${v.id}/edit`}>{t('Edit')}</Link>
                                                </Button>
                                                {actions.publish && (
                                                    <Button
                                                        variant="cta"
                                                        disabled={locked}
                                                        title={
                                                            locked
                                                                ? t('Publishing is locked until your company is verified by an administrator.')
                                                                : undefined
                                                        }
                                                        className="h-9 rounded-lg px-3 text-[13px] shadow-none disabled:bg-[#2a2a32] disabled:text-[#8b8b96] disabled:opacity-100"
                                                        onClick={() => act(v.id, 'publish')}
                                                    >
                                                        {t('Publish')}
                                                    </Button>
                                                )}
                                                {actions.close && (
                                                    <Button
                                                        variant="ghost"
                                                        className="h-9 rounded-lg border border-transparent px-3 text-[13px] font-medium text-[#b4b4be] hover:border-[#45454f] hover:bg-[#1c1c25] hover:text-[#b4b4be]"
                                                        onClick={() => act(v.id, 'close')}
                                                    >
                                                        {t('Close')}
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

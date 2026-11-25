import { AppFooter } from '@/components/app-footer';
import SimpleSelect from '@/components/simple-select';
import { TranslatedText } from '@/components/translated-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { VacancySalary } from '@/components/vacancy-salary';
import AppHeaderLayout from '@/layouts/app/app-header-layout';
import { type ContentTranslations, type TranslatedField } from '@/lib/content-translation';
import { useFormat, useT } from '@/lib/i18n';
import { vacancyTagLabel } from '@/lib/labels';
import { type SalaryOriginal } from '@/lib/use-display-salary';
import { Head, router, usePage } from '@inertiajs/react';
import { Search as SearchIcon } from 'lucide-react';
import { FormEventHandler, useRef, useState } from 'react';

interface JobResult {
    id: number;
    slug: string;
    title: string;
    company: { name: string | null; slug: string | null };
    technologies: string[];
    required_skills: string[];
    seniority: string | null;
    work_type: string | null;
    employment_type: string | null;
    location: string | null;
    salary_min: number | null;
    salary_max: number | null;
    currency: string | null;
    salary: { original: SalaryOriginal } | null;
    relevance: number | null;
    published_at: string | null;
    /** Cached title translation that came with the page; `null` = none yet (spec 005). */
    translated: { title: TranslatedField | null };
}

interface SearchProps {
    results: JobResult[];
    meta: { page: number; per_page: number; total: number; ai: boolean };
    suggestions: string[];
    applied_filters: Record<string, unknown> & { q?: string | null };
}

function SearchSalaryLiveRegion() {
    const { settings } = usePage<{ settings?: { currency?: string } }>().props;
    const { t } = useT();
    const currency = (settings?.currency ?? 'EUR').toUpperCase();
    const previousCurrencyRef = useRef<string | null>(null);
    const announcementRef = useRef('');

    if (previousCurrencyRef.current === null) {
        previousCurrencyRef.current = currency;
    } else if (previousCurrencyRef.current !== currency) {
        announcementRef.current = t('Salaries updated to :currency', { currency });
        previousCurrencyRef.current = currency;
    }

    return (
        <div className="sr-only" aria-live="polite" aria-atomic="true">
            {announcementRef.current}
        </div>
    );
}

/** One polite announcement when the batch of card titles is translated after first paint. */
function SearchTranslationLiveRegion() {
    const { contentTranslations } = usePage<{ contentTranslations?: ContentTranslations }>().props;
    const { t, locale } = useT();
    const arrived =
        contentTranslations !== undefined &&
        contentTranslations.locale === locale &&
        Object.values(contentTranslations.items).some((item) => item?.status === 'translated');

    return (
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {arrived ? t('Job titles translated automatically') : ''}
        </div>
    );
}

export default function Search({ results, meta, suggestions, applied_filters }: SearchProps) {
    const [q, setQ] = useState<string>((applied_filters.q as string) ?? '');
    const [seniority, setSeniority] = useState<string>((applied_filters.seniority as string) ?? '');
    const [workType, setWorkType] = useState<string>((applied_filters.work_type as string) ?? '');
    const { t } = useT();
    const format = useFormat();

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        router.get(
            '/jobs',
            {
                q: q || undefined,
                seniority: seniority || undefined,
                work_type: workType || undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const reset = () => {
        setQ('');
        setSeniority('');
        setWorkType('');
        router.get('/jobs', {}, { preserveState: true, replace: true });
    };

    return (
        <>
            <Head title={t('Find IT jobs')} />
            <AppHeaderLayout />
            <main className="mx-auto min-h-[90vh] w-full max-w-5xl px-4 py-[var(--spacing-body-y)]">
                <h1 className="text-2xl font-semibold">{t('Find your next IT job')}</h1>

                <form onSubmit={submit} className="mt-6 flex flex-wrap items-center gap-3" role="search" aria-label={t('Job search')}>
                    <div className="relative min-w-64 flex-1">
                        <SearchIcon
                            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                            aria-hidden
                        />
                        <Input
                            type="search"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder={t('Try “React”, “DevOps”, “QA”…')}
                            className="pl-9"
                            aria-label={t('Search jobs')}
                        />
                    </div>

                    <SimpleSelect
                        ariaLabel={t('Seniority')}
                        value={seniority}
                        onChange={setSeniority}
                        options={[
                            { value: '', label: t('Any seniority') },
                            { value: 'junior', label: vacancyTagLabel('junior', t) },
                            { value: 'mid', label: vacancyTagLabel('mid', t) },
                            { value: 'senior', label: vacancyTagLabel('senior', t) },
                            { value: 'lead', label: vacancyTagLabel('lead', t) },
                        ]}
                    />

                    <SimpleSelect
                        ariaLabel={t('Work type')}
                        value={workType}
                        onChange={setWorkType}
                        options={[
                            { value: '', label: t('Any work type') },
                            { value: 'remote', label: vacancyTagLabel('remote', t) },
                            { value: 'hybrid', label: vacancyTagLabel('hybrid', t) },
                            { value: 'office', label: vacancyTagLabel('office', t) },
                        ]}
                    />

                    <Button type="submit" variant="cta" size="default">
                        {t('Search')}
                    </Button>
                    <Button type="button" variant="ghost" onClick={reset}>
                        {t('Reset')}
                    </Button>
                </form>

                <div className="text-muted-foreground mt-2 text-sm" aria-live="polite">
                    {meta.total === 1
                        ? t(':count job found', { count: format.number(meta.total) })
                        : t(':count jobs found', { count: format.number(meta.total) })}
                    {!meta.ai && meta.total > 0 ? <span className="ml-2">{t('(keyword match)')}</span> : null}
                </div>
                <SearchSalaryLiveRegion />
                <SearchTranslationLiveRegion />

                <div className="mt-6 grid gap-4">
                    {results.map((job) => (
                        <div
                            key={job.id}
                            className="group hover:border-foreground/50 hover:text-foreground relative rounded-xl border p-5 shadow-xs transition-colors duration-200 ease-in-out"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <TranslatedText
                                        as="h2"
                                        fieldKey={`vacancy:${job.id}:title`}
                                        original={job.title}
                                        hit={job.translated.title}
                                        href={`/jobs/${job.slug}`}
                                        className="text-lg font-semibold group-hover:underline"
                                        announce={false}
                                    />
                                    <p className="text-muted-foreground text-sm">
                                        {job.company.name}
                                        {job.location ? ` · ${job.location}` : ''}
                                        {job.work_type ? ` · ${vacancyTagLabel(job.work_type, t)}` : ''}
                                    </p>
                                </div>
                                <VacancySalary original={job.salary?.original} variant="compact" />
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                                {job.seniority && <Badge variant="secondary">{vacancyTagLabel(job.seniority, t)}</Badge>}
                                {[...new Set([...(job.required_skills ?? []), ...(job.technologies ?? [])])].slice(0, 6).map((tag) => (
                                    <Badge key={tag} variant="outline">
                                        {tag}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                {meta.total === 0 && (
                    <div className="mt-10 rounded-xl border p-8 text-center">
                        <p className="font-medium">{t('No jobs matched your search.')}</p>
                        {suggestions.length > 0 && (
                            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                                <span className="text-muted-foreground text-sm">{t('Try:')}</span>
                                {suggestions.map((s) => (
                                    <button
                                        key={s}
                                        type="button"
                                        onClick={() => {
                                            setQ(s);
                                            router.get('/jobs', { q: s }, { preserveState: true, replace: true });
                                        }}
                                        className="hover:bg-accent rounded-full border px-3 py-1 text-sm"
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {meta.total > meta.per_page && (
                    <div className="mt-8 flex items-center justify-center gap-2">
                        {meta.page > 1 && (
                            <Button
                                variant="outline"
                                onClick={() => router.get('/jobs', { ...applied_filters, page: meta.page - 1 }, { preserveState: true })}
                            >
                                {t('Previous')}
                            </Button>
                        )}
                        {meta.page * meta.per_page < meta.total && (
                            <Button
                                variant="outline"
                                onClick={() => router.get('/jobs', { ...applied_filters, page: meta.page + 1 }, { preserveState: true })}
                            >
                                {t('Next')}
                            </Button>
                        )}
                    </div>
                )}
            </main>
            <AppFooter />
        </>
    );
}

import { AppFooter } from '@/components/app-footer';
import MatchBadge from '@/components/match-badge';
import MatchRing from '@/components/match-ring';
import NumberInput from '@/components/number-input';
import SegmentedControl from '@/components/segmented-control';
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
import {
    buildSearchParams,
    companyInitials,
    isSlashShortcut,
    normalizeSort,
    pageCount,
    pageParams,
    parseSalaryFrom,
    resultTags,
    type SortValue,
} from '@/lib/search-filters';
import { type SalaryOriginal } from '@/lib/use-display-salary';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { BadgeCheck, ChevronLeft, ChevronRight, Search as SearchIcon, SearchX } from 'lucide-react';
import { FormEventHandler, KeyboardEvent as ReactKeyboardEvent, useRef, useState } from 'react';

interface JobMatch {
    score: number;
    category: string;
    reason: string;
    is_ai: boolean;
}

/** What the matcher goes on, sent only to a signed-in candidate with a profile (`null` otherwise). */
interface MatchingOn {
    seniority: string | null;
    skills: string[];
    languages: string[];
    work_type: string | null;
    gaps: ('skills' | 'seniority' | 'languages')[];
}

interface JobResult {
    id: number;
    slug: string;
    title: string;
    company: { name: string | null; slug: string | null; verified?: boolean };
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
    /** Null for a guest, an employer and a candidate without a profile (spec 009). */
    match: JobMatch | null;
}

interface SearchProps {
    results: JobResult[];
    meta: { page: number; per_page: number; total: number; ai: boolean };
    suggestions: string[];
    matching_on: MatchingOn | null;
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

function ResultCard({ job }: { job: JobResult }) {
    const { t } = useT();
    const format = useFormat();
    const tags = resultTags(job.required_skills, job.technologies, 6);
    const posted = job.published_at ? format.date(job.published_at, { day: 'numeric', month: 'short' }) : '';

    return (
        <li className="bg-card group hover:border-foreground/40 relative flex gap-4 rounded-xl border p-5 transition-colors duration-200 ease-in-out">
            <div
                aria-hidden
                className="bg-muted text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded-lg text-sm font-semibold"
            >
                {companyInitials(job.company.name)}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                        <TranslatedText
                            as="h2"
                            fieldKey={`vacancy:${job.id}:title`}
                            original={job.title}
                            hit={job.translated.title}
                            href={`/jobs/${job.slug}`}
                            className="text-lg font-semibold group-hover:underline"
                            announce={false}
                        />
                        <p className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm">
                            <span>{job.company.name}</span>
                            {job.company.verified && (
                                <span className="inline-flex items-center" title={t('Verified company')}>
                                    <BadgeCheck className="text-success size-4" aria-hidden />
                                    <span className="sr-only">{t('Verified company')}</span>
                                </span>
                            )}
                            {job.location ? <span>· {job.location}</span> : null}
                            {job.work_type ? <span>· {vacancyTagLabel(job.work_type, t)}</span> : null}
                            {posted ? <span>· {t('Posted :date', { date: posted })}</span> : null}
                        </p>
                    </div>
                    {job.match && (
                        <div className="flex items-center gap-3">
                            <MatchBadge category={job.match.category} />
                            <MatchRing score={job.match.score} category={job.match.category} aiScored={job.match.is_ai} />
                        </div>
                    )}
                </div>

                {job.match?.reason ? <p className="text-muted-foreground text-sm">{t(job.match.reason)}</p> : null}

                <div className="flex flex-wrap items-end justify-between gap-3">
                    <ul className="flex flex-wrap gap-1.5" aria-label={t('Tags')}>
                        {job.seniority && (
                            <li>
                                <Badge variant="secondary">{vacancyTagLabel(job.seniority, t)}</Badge>
                            </li>
                        )}
                        {tags.map((tag) => (
                            <li key={tag}>
                                <Badge variant="outline">{tag}</Badge>
                            </li>
                        ))}
                    </ul>
                    <VacancySalary original={job.salary?.original} variant="compact" />
                </div>
            </div>
        </li>
    );
}

/** "Matching on": the profile signals the match score goes on, with a hint for each one that is missing. */
function MatchingOnAside({ profile }: { profile: MatchingOn }) {
    const { t } = useT();
    const rows: { label: string; value: string }[] = [
        { label: t('Seniority'), value: profile.seniority ? vacancyTagLabel(profile.seniority, t) : '' },
        { label: t('Skills'), value: profile.skills.slice(0, 8).join(', ') },
        { label: t('Languages'), value: profile.languages.join(', ') },
        { label: t('Work type'), value: profile.work_type ? vacancyTagLabel(profile.work_type, t) : '' },
    ].filter((row) => row.value !== '');

    return (
        <aside aria-labelledby="matching-on-title" className="bg-card h-fit rounded-xl border p-5 lg:sticky lg:top-24">
            <h2 id="matching-on-title" className="font-display text-base font-semibold">
                {t('Matching on')}
            </h2>
            {rows.length > 0 && (
                <dl className="mt-3 grid gap-3 text-sm">
                    {rows.map((row) => (
                        <div key={row.label}>
                            <dt className="text-muted-foreground text-xs">{row.label}</dt>
                            <dd className="mt-0.5">{row.value}</dd>
                        </div>
                    ))}
                </dl>
            )}
            {profile.gaps.length > 0 && (
                <p className="text-muted-foreground mt-4 border-t pt-4 text-sm">
                    {t('Add your :fields to sharpen your matches.', {
                        fields: profile.gaps
                            .map((gap) => (gap === 'skills' ? t('skills') : gap === 'seniority' ? t('seniority') : t('languages')))
                            .join(', '),
                    })}{' '}
                    <Link href="/profile" className="text-foreground underline">
                        {t('Update profile')}
                    </Link>
                </p>
            )}
        </aside>
    );
}

export default function Search({ results, meta, suggestions, matching_on, applied_filters }: SearchProps) {
    const [q, setQ] = useState<string>((applied_filters.q as string) ?? '');
    const [seniority, setSeniority] = useState<string>((applied_filters.seniority as string) ?? '');
    const [workType, setWorkType] = useState<string>((applied_filters.work_type as string) ?? '');
    const [employment, setEmployment] = useState<string>((applied_filters.employment_type as string) ?? '');
    const [salaryFrom, setSalaryFrom] = useState<number | ''>(parseSalaryFrom(applied_filters.salary_min));
    const sort = normalizeSort(applied_filters.sort);
    const searchRef = useRef<HTMLInputElement>(null);
    const { t } = useT();
    const format = useFormat();

    const go = (state: { sort: SortValue; q: string; seniority: string; workType: string; employment: string; salaryFrom: number | '' }) =>
        router.get(
            '/jobs',
            buildSearchParams({
                q: state.q,
                seniority: state.seniority,
                work_type: state.workType,
                employment_type: state.employment,
                salary_min: state.salaryFrom,
                sort: state.sort,
            }),
            { preserveState: true, replace: true },
        );

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        go({ sort, q, seniority, workType, employment, salaryFrom });
    };

    const reset = () => {
        setQ('');
        setSeniority('');
        setWorkType('');
        setEmployment('');
        setSalaryFrom('');
        router.get('/jobs', {}, { preserveState: true, replace: true });
    };

    // Sort keeps the filters that are applied now (what the URL says), not unsent edits.
    const changeSort = (next: SortValue) =>
        go({
            sort: next,
            q: (applied_filters.q as string) ?? '',
            seniority: (applied_filters.seniority as string) ?? '',
            workType: (applied_filters.work_type as string) ?? '',
            employment: (applied_filters.employment_type as string) ?? '',
            salaryFrom: parseSalaryFrom(applied_filters.salary_min),
        });

    // "/" focuses the search input; scoped to the page region, not a global handler.
    const onRegionKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
        if (isSlashShortcut(event.nativeEvent)) {
            event.preventDefault();
            searchRef.current?.focus();
        }
    };

    return (
        <>
            <Head title={t('Find IT jobs')} />
            <AppHeaderLayout />
            <main className="mx-auto min-h-[90vh] w-full max-w-5xl px-4 py-[var(--spacing-body-y)]" onKeyDown={onRegionKeyDown}>
                <h1 className="text-2xl font-semibold">{t('Find your next IT job')}</h1>

                <form onSubmit={submit} className="mt-6 flex flex-col gap-3" role="search" aria-label={t('Job search')}>
                    <div className="glass flex items-center gap-2 rounded-xl p-2">
                        <SearchIcon className="text-muted-foreground pointer-events-none ml-2 size-4 shrink-0" aria-hidden />
                        <Input
                            ref={searchRef}
                            type="search"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder={t('Try “React”, “DevOps”, “QA”…')}
                            className="border-0 bg-transparent shadow-none focus-visible:ring-0"
                            aria-label={t('Search jobs')}
                            aria-keyshortcuts="/"
                        />
                        <kbd
                            aria-hidden
                            className="text-muted-foreground border-border hidden rounded border px-1.5 py-0.5 font-mono text-xs sm:inline-block"
                        >
                            /
                        </kbd>
                        <Button type="submit" variant="cta" size="default">
                            {t('Search')}
                        </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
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

                        <SimpleSelect
                            ariaLabel={t('Employment')}
                            value={employment}
                            onChange={setEmployment}
                            options={[
                                { value: '', label: t('Any employment') },
                                { value: 'full', label: vacancyTagLabel('full', t) },
                                { value: 'part', label: vacancyTagLabel('part', t) },
                                { value: 'contract', label: vacancyTagLabel('contract', t) },
                                { value: 'intern', label: vacancyTagLabel('intern', t) },
                            ]}
                        />

                        <div className="w-40">
                            <NumberInput value={salaryFrom} onChange={setSalaryFrom} min={0} step={500} placeholder={t('Salary from')} />
                        </div>

                        <Button type="button" variant="ghost" onClick={reset}>
                            {t('Reset')}
                        </Button>
                    </div>
                </form>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-muted-foreground text-sm" aria-live="polite">
                        {meta.total === 1
                            ? t(':count job found', { count: format.number(meta.total) })
                            : t(':count jobs found', { count: format.number(meta.total) })}
                        {!meta.ai && meta.total > 0 ? <span className="ml-2">{t('(keyword match)')}</span> : null}
                    </div>
                    <SegmentedControl
                        aria-label={t('Sort by')}
                        value={sort}
                        onChange={changeSort}
                        options={[
                            { value: 'relevance', label: t('Best match') },
                            { value: 'newest', label: t('Newest') },
                            { value: 'salary', label: t('Salary') },
                        ]}
                    />
                </div>
                <SearchSalaryLiveRegion />
                <SearchTranslationLiveRegion />

                {!meta.ai && meta.total > 0 && (
                    <p className="text-muted-foreground mt-3 text-sm" role="note">
                        {t('These results are keyword matches. AI ranking is not available right now.')}
                    </p>
                )}

                <div className={matching_on ? 'mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]' : 'mt-6'}>
                    <div className="min-w-0">
                        {results.length > 0 && (
                            <ul className="grid gap-4">
                                {results.map((job) => (
                                    <ResultCard key={job.id} job={job} />
                                ))}
                            </ul>
                        )}

                        {meta.total === 0 && (
                            <div className="bg-card rounded-xl border p-8 text-center">
                                <SearchX className="text-muted-foreground mx-auto size-8" aria-hidden />
                                <p className="mt-3 font-medium">{t('No jobs matched your search.')}</p>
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
                                                className="text-muted-foreground hover:text-foreground hover:border-foreground/40 focus-visible:ring-ring/50 cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]"
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <Button type="button" variant="outline" className="mt-5" onClick={reset}>
                                    {t('Reset')}
                                </Button>
                            </div>
                        )}

                        {meta.total > meta.per_page && (
                            <nav aria-label={t('Pagination')} className="mt-8 flex items-center justify-center gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={meta.page <= 1}
                                    onClick={() => router.get('/jobs', pageParams(applied_filters, meta.page - 1), { preserveState: true })}
                                >
                                    <ChevronLeft className="size-4" aria-hidden />
                                    {t('Previous')}
                                </Button>
                                <span className="text-muted-foreground num text-sm" aria-current="page">
                                    {t('Page :page of :pages', {
                                        page: format.number(meta.page),
                                        pages: format.number(pageCount(meta.total, meta.per_page)),
                                    })}
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={meta.page >= pageCount(meta.total, meta.per_page)}
                                    onClick={() => router.get('/jobs', pageParams(applied_filters, meta.page + 1), { preserveState: true })}
                                >
                                    {t('Next')}
                                    <ChevronRight className="size-4" aria-hidden />
                                </Button>
                            </nav>
                        )}
                    </div>

                    {matching_on && <MatchingOnAside profile={matching_on} />}
                </div>
            </main>
            <AppFooter />
        </>
    );
}

import { AppFooter } from '@/components/app-footer';
import AppLogoMark from '@/components/app-logo-mark';
import MatchRing from '@/components/match-ring';
import NumberInput from '@/components/number-input';
import ScoreChip from '@/components/score-chip';
import SegmentedControl from '@/components/segmented-control';
import SimpleSelect from '@/components/simple-select';
import { TranslatedText } from '@/components/translated-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { VacancySalary } from '@/components/vacancy-salary';
import AppHeaderLayout from '@/layouts/app/app-header-layout';
import { type ContentTranslations, type TranslatedField } from '@/lib/content-translation';
import { relativeTime } from '@/lib/dashboard';
import { avatarTone, type AvatarTone } from '@/lib/home-content';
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
    resultMetaTags,
    resultsSummary,
    resultTags,
    searchCopy,
    visiblePages,
    type SortValue,
} from '@/lib/search-filters';
import { currencyDisplay } from '@/lib/settings-options';
import { type SalaryOriginal } from '@/lib/use-display-salary';
import { cn } from '@/lib/utils';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { BadgeCheck, Info, Languages, Search as SearchIcon, SearchX } from 'lucide-react';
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

/** Board filter chip: 40 px, dark fill; a chosen value takes the blue tint. */
const filterTrigger =
    'h-10 w-auto gap-2.5 rounded-[9px] border-[#262630] bg-[#16161d] px-3.5 text-sm font-medium text-[#c9c9d1] shadow-none hover:border-[#45454f] hover:bg-[#1c1c25] data-[state=open]:border-accent-blue';
const filterTriggerActive = 'border-accent-blue/35 bg-accent-blue/12 text-[#b9d1ff] hover:bg-accent-blue/20';
const filterPanel = 'w-60 rounded-xl border-[#2c2c36] bg-[#17171f] shadow-[0_18px_48px_rgba(0,0,0,0.55)]';
const filterOption = 'h-10 rounded-lg px-3 text-sm';
const pageButton =
    'focus-visible:ring-ring/50 inline-flex h-10 cursor-pointer items-center justify-center rounded-[9px] border text-sm transition-colors duration-200 ease-in-out outline-none hover:border-[#45454f] hover:bg-[#1c1c25] focus-visible:ring-[3px] disabled:pointer-events-none disabled:text-muted-foreground';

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

/** Stable logo-tile colours per company: the same name always lands on the same tone. */
function companyTone(name: string | null): AvatarTone {
    let hash = 0;
    for (const char of name ?? '') hash = (hash * 31 + char.charCodeAt(0)) >>> 0;

    return avatarTone(hash);
}

const tagClass = 'text-text-secondary inline-flex h-[26px] items-center rounded-md bg-[#1c1c25] px-2.5 text-[13px]';

function ResultCard({ job }: { job: JobResult }) {
    const { t, locale } = useT();
    const metaTags = resultMetaTags(job, t);
    const skillTags = resultTags(job.required_skills, job.technologies, 3);
    const tone = companyTone(job.company.name);
    const posted = job.published_at ? relativeTime(job.published_at, new Date(), locale) : '';
    const separator = (
        <span aria-hidden="true" className="text-[#4a4a55]">
            ·
        </span>
    );

    return (
        <li className="group relative flex flex-wrap gap-5 rounded-2xl border border-[#23232c] bg-[#131319] px-6 py-[22px] transition-colors duration-200 ease-in-out hover:border-[#4a4a57]">
            <div
                aria-hidden
                className="font-display flex size-[52px] shrink-0 items-center justify-center rounded-xl text-[17px] font-semibold"
                style={{ backgroundColor: tone.background, color: tone.color }}
            >
                {companyInitials(job.company.name)}
            </div>
            <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5">
                <div className="flex flex-col gap-1">
                    <TranslatedText
                        as="h2"
                        fieldKey={`vacancy:${job.id}:title`}
                        original={job.title}
                        hit={job.translated.title}
                        href={`/jobs/${job.slug}`}
                        className="font-display text-xl leading-tight font-semibold text-[#ececf0] transition-colors duration-200 ease-in-out group-hover:text-white"
                        announce={false}
                    />
                    <p className="text-text-secondary flex flex-wrap items-center gap-2 text-sm">
                        <span>{job.company.name}</span>
                        {job.company.verified && (
                            <span className="inline-flex items-center gap-1 text-xs text-[var(--match-excellent)]">
                                <BadgeCheck className="size-3" strokeWidth={3} aria-hidden />
                                {t('Verified')}
                            </span>
                        )}
                        {job.location ? (
                            <>
                                {separator}
                                <span>{job.location}</span>
                            </>
                        ) : null}
                        {posted ? (
                            <>
                                {separator}
                                <span className="text-muted-foreground">{posted.charAt(0).toUpperCase() + posted.slice(1)}</span>
                            </>
                        ) : null}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <ul className="flex flex-wrap gap-1.5" aria-label={t('Tags')}>
                        {metaTags.map((tag) => (
                            <li key={tag} className={tagClass}>
                                {tag}
                            </li>
                        ))}
                        {skillTags.map((tag) => (
                            <li key={`skill:${tag}`} className={tagClass}>
                                {tag}
                            </li>
                        ))}
                    </ul>
                    <div className="ml-2">
                        <VacancySalary original={job.salary?.original} variant="card" />
                    </div>
                </div>

                {job.match?.reason ? (
                    <p className="text-text-secondary flex items-center gap-2 text-[13px]">
                        <AppLogoMark aria-hidden="true" className="size-3.5 shrink-0 [&_path]:fill-[var(--accent-blue)]" />
                        {t(job.match.reason)}
                    </p>
                ) : null}
            </div>
            {job.match && (
                <div className="flex min-w-24 flex-none flex-col items-center justify-center gap-2">
                    <MatchRing
                        score={job.match.score}
                        category={job.match.category}
                        aiScored={job.match.is_ai}
                        size={64}
                        ringWidth={6}
                        valueClassName="font-mono text-[17px]"
                    />
                    {job.match.is_ai && <ScoreChip category={job.match.category} />}
                </div>
            )}
        </li>
    );
}

/** "Matching on": the profile signals the match score goes on, with a hint for each one that is missing. */
function MatchingOnAside({ profile }: { profile: MatchingOn }) {
    const { t } = useT();
    const copy = searchCopy(t);
    const skills = profile.skills.slice(0, 8);
    const rows: { label: string; value: string }[] = [
        { label: t('Languages'), value: profile.languages.join(', ') },
        { label: t('Seniority'), value: profile.seniority ? vacancyTagLabel(profile.seniority, t) : '' },
        { label: t('Work type'), value: profile.work_type ? vacancyTagLabel(profile.work_type, t) : '' },
    ].filter((row) => row.value !== '');

    return (
        <aside aria-labelledby="matching-on-title" className="flex flex-[1_1_280px] flex-col gap-4 lg:sticky lg:top-24">
            <div className="flex flex-col gap-4 rounded-2xl border border-[#23232c] bg-[#131319] p-[22px]">
                <div className="flex items-center gap-2.5">
                    <AppLogoMark aria-hidden="true" className="h-[22px] w-[18px] shrink-0" />
                    <h2 id="matching-on-title" className="font-display text-[17px] font-semibold">
                        {copy.matchingOn}
                    </h2>
                </div>
                <div className="flex flex-col gap-3 text-[13px]">
                    {skills.length > 0 && (
                        <div className="flex flex-col gap-1.5">
                            <span className="text-muted-foreground">{copy.skillsLabel}</span>
                            <ul className="flex flex-wrap gap-1.5">
                                {skills.map((skill) => (
                                    <li key={skill} className="text-accent-blue-text bg-accent-blue/15 rounded-md px-2 py-[3px]">
                                        {skill}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {rows.map((row) => (
                        <div key={row.label} className="flex justify-between gap-3">
                            <span className="text-muted-foreground">{row.label}</span>
                            <span className="text-text-secondary text-right">{row.value}</span>
                        </div>
                    ))}
                </div>
                <Link
                    href="/profile"
                    className="focus-visible:ring-ring/50 flex h-10 items-center justify-center rounded-[9px] border border-[#2c2c36] text-sm font-medium transition-colors duration-200 ease-in-out outline-none hover:border-[#45454f] hover:bg-[#1c1c25] focus-visible:ring-[3px]"
                >
                    {copy.editProfile}
                </Link>
            </div>
            {profile.gaps.length > 0 && (
                <div className="bg-accent-blue/[0.07] border-accent-blue/20 text-text-secondary flex gap-3 rounded-2xl border px-5 py-[18px] text-sm leading-[1.55]">
                    <Info className="text-accent-blue-text mt-0.5 size-[18px] shrink-0" aria-hidden />
                    <p>
                        {t('Add your :fields to sharpen your matches.', {
                            fields: profile.gaps
                                .map((gap) => (gap === 'skills' ? t('skills') : gap === 'seniority' ? t('seniority') : t('languages')))
                                .join(', '),
                        })}{' '}
                        <Link href="/profile" className="text-foreground underline">
                            {t('Update profile')}
                        </Link>
                    </p>
                </div>
            )}
            <p className="text-text-secondary rounded-2xl border border-dashed border-[#2c2c36] px-5 py-4 text-[13px] leading-[1.55]">
                <span className="text-muted-foreground font-mono text-xs font-semibold">kw</span> {copy.keywordNote}
            </p>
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
    const copy = searchCopy(t);
    const { settings } = usePage<{ settings?: { currency?: string } }>().props;
    const pages = pageCount(meta.total, meta.per_page);
    const summary = resultsSummary(
        meta.total,
        { ranked: matching_on !== null && meta.ai && sort === 'relevance', keyword: !meta.ai },
        t,
        format.number,
    );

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

    const goToPage = (page: number) => router.get('/jobs', pageParams(applied_filters, page), { preserveState: true });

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
            <main className="min-h-[90vh] px-6 py-[50px]" onKeyDown={onRegionKeyDown}>
                <div className="mx-auto flex max-w-[1200px] flex-col gap-7">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="flex flex-col gap-2.5">
                            <span className="text-muted-foreground font-mono text-xs font-medium tracking-[0.08em] uppercase">{copy.eyebrow}</span>
                            <h1 className="font-display text-[clamp(32px,4vw,48px)] leading-[1.05] font-semibold tracking-[-0.03em]">
                                {copy.titleLead}{' '}
                                <span className="font-accent text-accent-blue text-[length:inherit] font-normal italic">{copy.titleAccent}</span>
                            </h1>
                        </div>
                        <span className="text-muted-foreground inline-flex items-center gap-2 text-sm">
                            <Languages className="size-4" aria-hidden />
                            {copy.hint}
                        </span>
                    </div>

                    <form onSubmit={submit} className="flex flex-col gap-7" role="search" aria-label={t('Job search')}>
                        <div className="glass flex flex-wrap gap-2 rounded-[18px] p-2">
                            <div className="focus-within:ring-ring/50 flex h-14 flex-[1_1_320px] items-center gap-3 rounded-xl border border-[#22222b] bg-[#0f0f14] px-[18px] focus-within:ring-[3px]">
                                <SearchIcon className="text-muted-foreground pointer-events-none size-5 shrink-0" aria-hidden />
                                <Input
                                    ref={searchRef}
                                    type="search"
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder={t('Try “React”, “DevOps”, “QA”…')}
                                    className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-base font-medium shadow-none focus-visible:ring-0"
                                    aria-label={t('Search jobs')}
                                    aria-keyshortcuts="/"
                                />
                                <kbd
                                    aria-hidden
                                    className="text-muted-foreground hidden rounded-[5px] border border-[#2c2c36] px-1.5 py-0.5 font-mono text-xs font-medium sm:inline-block"
                                >
                                    /
                                </kbd>
                            </div>
                            <Button type="submit" variant="cta" className="h-14 rounded-xl px-7 text-[17px]">
                                {t('Search')}
                            </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <SimpleSelect
                                ariaLabel={t('Seniority')}
                                value={seniority}
                                onChange={setSeniority}
                                className={cn(filterTrigger, seniority !== '' && filterTriggerActive)}
                                contentClassName={filterPanel}
                                itemClassName={filterOption}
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
                                className={cn(filterTrigger, workType !== '' && filterTriggerActive)}
                                contentClassName={filterPanel}
                                itemClassName={filterOption}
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
                                className={cn(filterTrigger, employment !== '' && filterTriggerActive)}
                                contentClassName={filterPanel}
                                itemClassName={filterOption}
                                options={[
                                    { value: '', label: t('Any employment') },
                                    { value: 'full', label: vacancyTagLabel('full', t) },
                                    { value: 'part', label: vacancyTagLabel('part', t) },
                                    { value: 'contract', label: vacancyTagLabel('contract', t) },
                                    { value: 'intern', label: vacancyTagLabel('intern', t) },
                                ]}
                            />

                            <div className="w-40">
                                <NumberInput
                                    value={salaryFrom}
                                    onChange={setSalaryFrom}
                                    min={0}
                                    step={500}
                                    placeholder={t('Salary from')}
                                    inputClassName="h-10 rounded-[9px] border-[#262630] bg-[#16161d] text-sm font-medium shadow-none"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={reset}
                                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 h-10 cursor-pointer rounded-[9px] border border-transparent px-3 text-sm font-medium transition-colors duration-200 ease-in-out outline-none hover:border-[#45454f] hover:bg-[#1c1c25] focus-visible:ring-[3px]"
                            >
                                {t('Reset')}
                            </button>

                            <SegmentedControl
                                aria-label={t('Sort by')}
                                variant="quiet"
                                className="ml-auto"
                                value={sort}
                                onChange={changeSort}
                                options={[
                                    { value: 'relevance', label: t('Best match') },
                                    { value: 'newest', label: t('Newest') },
                                    { value: 'salary', label: t('Salary') },
                                ]}
                            />
                        </div>
                    </form>

                    <SearchSalaryLiveRegion />
                    <SearchTranslationLiveRegion />

                    <div className="flex flex-wrap items-start gap-7">
                        <section aria-label={t('Results')} className="flex min-w-0 flex-[999_1_620px] flex-col gap-3.5">
                            <div className="text-muted-foreground flex items-center justify-between gap-3 text-sm">
                                <span aria-live="polite">
                                    <strong className="text-foreground font-semibold">{summary.count}</strong>
                                    {summary.note ? <> · {summary.note}</> : null}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    {copy.salariesIn}{' '}
                                    <strong className="text-text-secondary font-medium">{currencyDisplay(settings?.currency)}</strong>
                                </span>
                            </div>

                            {!meta.ai && meta.total > 0 && (
                                <p className="text-muted-foreground text-sm" role="note">
                                    {t('These results are keyword matches. AI ranking is not available right now.')}
                                </p>
                            )}

                            {results.length > 0 && (
                                <ul className="flex flex-col gap-3.5">
                                    {results.map((job) => (
                                        <ResultCard key={job.id} job={job} />
                                    ))}
                                </ul>
                            )}

                            {meta.total === 0 && (
                                <div className="rounded-2xl border border-[#23232c] bg-[#131319] p-8 text-center">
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
                                                    className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 h-8 cursor-pointer rounded-lg border border-[#262630] px-3 text-sm transition-colors duration-200 ease-in-out outline-none hover:border-[#4a4a57] focus-visible:ring-[3px]"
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
                                <nav aria-label={t('Pagination')} className="flex items-center justify-between gap-3 pt-3">
                                    <button
                                        type="button"
                                        disabled={meta.page <= 1}
                                        onClick={() => goToPage(meta.page - 1)}
                                        className={cn(pageButton, 'border-[#262630] px-4')}
                                    >
                                        {t('Previous')}
                                    </button>
                                    <div className="flex gap-1.5 font-mono text-sm font-medium">
                                        <span className="sr-only">
                                            {t('Page :page of :pages', { page: format.number(meta.page), pages: format.number(pages) })}
                                        </span>
                                        {visiblePages(meta.page, pages).map((n, i) =>
                                            n === null ? (
                                                <span
                                                    key={`gap-${i}`}
                                                    aria-hidden
                                                    className="text-muted-foreground flex size-10 items-center justify-center"
                                                >
                                                    …
                                                </span>
                                            ) : (
                                                <button
                                                    key={n}
                                                    type="button"
                                                    aria-current={n === meta.page ? 'page' : undefined}
                                                    aria-label={t('Page :page of :pages', { page: format.number(n), pages: format.number(pages) })}
                                                    onClick={() => goToPage(n)}
                                                    className={cn(
                                                        pageButton,
                                                        'w-10',
                                                        n === meta.page
                                                            ? 'text-foreground border-transparent bg-[#262630]'
                                                            : 'border-transparent text-[#b4b4be]',
                                                    )}
                                                >
                                                    {format.number(n)}
                                                </button>
                                            ),
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        disabled={meta.page >= pages}
                                        onClick={() => goToPage(meta.page + 1)}
                                        className={cn(pageButton, 'border-[#262630] px-4')}
                                    >
                                        {t('Next')}
                                    </button>
                                </nav>
                            )}
                        </section>

                        {matching_on && <MatchingOnAside profile={matching_on} />}
                    </div>
                </div>
            </main>
            <AppFooter />
        </>
    );
}

import AppLogoMark from '@/components/app-logo-mark';
import { Icon } from '@/components/icon';
import MatchRing from '@/components/match-ring';
import ScopeBackdrop from '@/components/scope-backdrop';
import { Button } from '@/components/ui/button';
import {
    avatarTone,
    employerBullets,
    HOME_TRY_TERMS,
    homeCopy,
    homeSearchHref,
    matchingSteps,
    parseDemo,
    roleChips,
    samplePipeline,
    type FeaturedVacancy,
    type StepMockup,
} from '@/lib/home-content';
import { useT } from '@/lib/i18n';
import { categoryColor, matchCategoryLabel, vacancyTagLabel } from '@/lib/labels';
import { userInitials } from '@/lib/shell-nav';
import { useDisplaySalary, type SalaryOriginal } from '@/lib/use-display-salary';
import { Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, Check, ChevronDown, FileText, Languages, MapPin, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';

/** Board eyebrow: mono 12 px, uppercase, brand red. */
const eyebrowClass = 'font-mono text-xs font-medium tracking-[0.08em] text-brand uppercase';
const sectionTitleClass = 'font-display text-[clamp(30px,3.6vw,44px)] leading-[1.1] font-semibold tracking-[-0.025em]';
const chipBase =
    'text-text-secondary hover:text-foreground hover:border-[#4a4a57] focus-visible:ring-ring/50 inline-flex cursor-pointer items-center border border-[#262630] transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]';
const tryChipClass = `${chipBase} h-8 rounded-lg px-3`;
const roleChipClass = `${chipBase} h-11 rounded-[10px] px-[18px] text-[15px]`;
const tokenClass = 'rounded-md border border-[#2c2c36] bg-[#1a1a22] px-2 py-0.5 text-[13px]';
const innerPanel = 'flex min-h-24 flex-col rounded-xl border border-[#1f1f28] bg-field p-4';

/** Category chip of the board: tinted fill, no border, optional mono score in front. */
function ScoreChip({ category, score }: { category: string | null | undefined; score?: number }) {
    const { t } = useT();
    const color = categoryColor(category);

    return (
        <span
            data-slot="score-chip"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap"
            style={{ color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`, height: score === undefined ? 22 : 26 }}
        >
            {score !== undefined && <span className="num">{score}%</span>}
            {matchCategoryLabel(category, t)}
        </span>
    );
}

function FeaturedSalary({ original }: { original: SalaryOriginal | null | undefined }) {
    const { t } = useT();
    const display = useDisplaySalary(original);

    if (display.label == null) {
        return null;
    }

    return (
        <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-semibold">{display.label}</span>
            {(original?.period ?? 'month') === 'month' && <span className="text-muted-foreground text-[13px]">/ {t('month')}</span>}
        </div>
    );
}

function StepIllustration({ mockup }: { mockup: StepMockup }) {
    if (mockup.kind === 'skills') {
        return (
            <div className={`${innerPanel} flex-row flex-wrap content-start gap-1.5`}>
                {mockup.chips.map((chip) => (
                    <span
                        key={chip.label}
                        className={
                            chip.accent
                                ? 'text-accent-blue-text bg-accent-blue/15 inline-flex h-7 items-center rounded-md px-2.5 text-[13px]'
                                : 'text-text-secondary inline-flex h-7 items-center rounded-md bg-[#1c1c25] px-2.5 text-[13px]'
                        }
                    >
                        {chip.label}
                    </span>
                ))}
                <span className="text-muted-foreground inline-flex h-7 items-center rounded-md border border-dashed border-[#34343f] px-2.5 text-[13px]">
                    {mockup.add}
                </span>
            </div>
        );
    }

    if (mockup.kind === 'factors') {
        return (
            <div className={`${innerPanel} text-text-secondary gap-2.5 text-[13px]`}>
                {mockup.rows.map((row) => (
                    <div key={row.label} className="flex items-center gap-2.5">
                        <span className="w-[76px]">{row.label}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-[#22222b]">
                            <span
                                className="block h-full"
                                style={{ width: `${row.value}%`, backgroundColor: row.good ? 'var(--match-excellent)' : 'var(--match-potential)' }}
                            />
                        </span>
                        <span className="num w-8 text-right">{row.value}</span>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className={`${innerPanel} gap-2`}>
            <div className="text-muted-foreground flex h-8 items-center rounded-[7px] border border-[#262630] bg-[#16161d] px-3 text-[13px]">
                {mockup.email}
            </div>
            <div className="text-text-secondary flex h-8 items-center gap-2 rounded-[7px] border border-dashed border-[#34343f] bg-[#16161d] px-3 text-[13px]">
                <Icon iconNode={FileText} className="size-3.5" />
                {mockup.file}
            </div>
            <div className="bg-brand flex h-8 items-center justify-center rounded-[7px] text-[13px] font-semibold text-white">{mockup.action}</div>
        </div>
    );
}

export default function AppHomeContent() {
    const { filters, featured = [] } = usePage<{ filters?: { search?: string | null }; featured?: FeaturedVacancy[] }>().props;
    const [search, setSearch] = useState<string>(filters?.search ?? '');
    const { t } = useT();
    const copy = homeCopy(t);
    const demo = parseDemo(t);
    const steps = matchingSteps(t);
    const sample = samplePipeline(t);

    const onSubmitForm = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        router.get(
            '/jobs',
            { q: search },
            {
                replace: true,
                preserveState: true,
            },
        );
    };

    return (
        <main>
            {/* Hero */}
            <section aria-labelledby="hero-title" className="overflow-hidden border-b border-[#17171e]">
                <ScopeBackdrop className="px-6 pt-[104px] pb-24">
                    <div className="mx-auto flex max-w-[960px] flex-col items-center gap-7 text-center">
                        <span className="text-text-secondary bg-card/80 inline-flex h-8 items-center gap-2.5 rounded-full border border-[#262630] px-3.5 font-mono text-xs font-medium tracking-[0.06em] uppercase">
                            <span aria-hidden="true" className="bg-accent-blue size-1.5 rounded-full" />
                            {copy.eyebrow}
                        </span>
                        <h1
                            id="hero-title"
                            className="font-display text-[clamp(42px,6.4vw,84px)] leading-[1.02] font-semibold tracking-[-0.035em] break-words"
                        >
                            {t('finding the')}{' '}
                            <span className="font-accent text-accent-blue text-[length:inherit] font-normal tracking-[-0.01em] italic">
                                {t('right company')}
                            </span>
                            <br />
                            {t('is easier than ever.')}
                        </h1>
                        <p className="text-text-secondary max-w-[620px] text-[19px] leading-[1.6]">{copy.lead}</p>

                        <form className="relative mt-5 w-full max-w-[820px]" id="search-form" role="search" onSubmit={onSubmitForm}>
                            {[
                                '-top-3.5 -left-3.5 border-t-2 border-l-2',
                                '-top-3.5 -right-3.5 border-t-2 border-r-2',
                                '-bottom-3.5 -left-3.5 border-b-2 border-l-2',
                                '-right-3.5 -bottom-3.5 border-r-2 border-b-2',
                            ].map((corner) => (
                                <span key={corner} aria-hidden="true" className={`border-brand pointer-events-none absolute size-5 ${corner}`} />
                            ))}
                            <div className="glass flex flex-wrap items-center gap-2 rounded-[20px] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
                                <label
                                    htmlFor="home-search"
                                    className="bg-field flex h-14 min-w-[300px] flex-[1_1_300px] items-center gap-3 rounded-xl border border-[#22222b] px-[18px]"
                                >
                                    <Icon iconNode={Search} className="text-muted-foreground size-5 shrink-0" />
                                    <span className="sr-only">{copy.searchLabel}</span>
                                    <input
                                        id="home-search"
                                        type="text"
                                        value={search}
                                        placeholder={copy.searchPlaceholder}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="placeholder:text-muted-foreground text-foreground h-full min-w-0 flex-1 bg-transparent text-base font-medium outline-none"
                                    />
                                </label>
                                {/* Moldova is the only region, so this is a static field, not a dropdown. */}
                                <div className="text-text-secondary bg-field flex h-14 flex-[0_1_220px] items-center justify-between gap-2.5 rounded-xl border border-[#22222b] px-[18px] text-[15px] font-medium">
                                    <span className="flex items-center gap-2.5">
                                        <Icon iconNode={MapPin} className="text-muted-foreground size-[18px]" />
                                        {copy.region}
                                    </span>
                                    <Icon iconNode={ChevronDown} className="size-3.5" strokeWidth={2.5} />
                                </div>
                                <Button type="submit" variant="cta" className="h-14 flex-none rounded-xl px-7 text-[17px]">
                                    {copy.searchJobs}
                                </Button>
                            </div>
                        </form>

                        <div className="text-muted-foreground mt-3.5 flex flex-wrap items-center justify-center gap-2.5 text-sm">
                            <span>{copy.tryLabel}</span>
                            {HOME_TRY_TERMS.map((term) => (
                                <Link key={term} href={homeSearchHref(term)} className={tryChipClass}>
                                    {term}
                                </Link>
                            ))}
                        </div>

                        <div className="text-text-secondary border-accent-blue/20 bg-accent-blue/10 flex flex-wrap items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm">
                            <AppLogoMark aria-hidden="true" className="size-4 [&_path]:fill-[var(--accent-blue)]" />
                            <span className="text-accent-blue-text font-medium">{demo.lead}</span>
                            <span>{demo.example}</span>
                            {demo.tokens.map((token) => (
                                <span key={token} className={tokenClass}>
                                    {token}
                                </span>
                            ))}
                        </div>
                    </div>
                </ScopeBackdrop>
            </section>

            {/* 01 · Ranked for you */}
            {featured.length > 0 && (
                <section id="ranked" aria-labelledby="ranked-title" className="scroll-mt-24 px-6 py-24">
                    <div className="mx-auto flex max-w-[1200px] flex-col gap-10">
                        <div className="flex flex-wrap items-end justify-between gap-5">
                            <div className="flex max-w-[640px] flex-col gap-3">
                                <span className={eyebrowClass}>{copy.feedEyebrow}</span>
                                <h2 id="ranked-title" className={sectionTitleClass}>
                                    {copy.feedTitle}
                                </h2>
                                <p className="text-text-secondary text-[17px] leading-[1.6]">{copy.feedLead}</p>
                            </div>
                            <Button asChild variant="outline" className="h-11 rounded-[9px] border-[#2c2c36] bg-transparent px-[18px] text-[15px]">
                                <Link href="/jobs">
                                    {copy.seeAllJobs}
                                    <Icon iconNode={ArrowRight} className="size-4" />
                                </Link>
                            </Button>
                        </div>

                        <ul className="grid [grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-5">
                            {featured.map((job, index) => {
                                const tone = avatarTone(index);
                                const tags = [job.seniority, job.work_type].filter((tag): tag is string => !!tag);

                                return (
                                    <li
                                        key={job.id}
                                        data-slot="featured-card"
                                        className="group bg-card relative flex flex-col gap-5 rounded-2xl border border-[#23232c] p-6 transition-colors duration-200 ease-in-out hover:border-[#4a4a57]"
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span
                                                    aria-hidden="true"
                                                    className="font-display flex size-11 shrink-0 items-center justify-center rounded-[10px] text-[15px] font-semibold"
                                                    style={{ backgroundColor: tone.background, color: tone.color }}
                                                >
                                                    {userInitials(job.company.name ?? '')}
                                                </span>
                                                <div className="flex min-w-0 flex-col gap-0.5">
                                                    <span className="truncate text-sm font-medium">{job.company.name}</span>
                                                    {job.location && <span className="text-muted-foreground truncate text-xs">{job.location}</span>}
                                                </div>
                                            </div>
                                            {job.match && (
                                                <MatchRing
                                                    score={job.match.score}
                                                    category={job.match.category}
                                                    aiScored={job.match.is_ai}
                                                    size={56}
                                                />
                                            )}
                                        </div>
                                        <div className="flex flex-col gap-3">
                                            <h3 className="font-display text-[21px] leading-[1.25] font-semibold text-[#ececf0] transition-colors duration-200 ease-in-out group-hover:text-white">
                                                <Link href={`/jobs/${job.slug}`} className="after:absolute after:inset-0 after:rounded-2xl">
                                                    {job.title}
                                                </Link>
                                            </h3>
                                            {tags.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {tags.map((tag) => (
                                                        <span
                                                            key={tag}
                                                            className="text-text-secondary inline-flex h-[26px] items-center rounded-md bg-[#1c1c25] px-2.5 text-[13px]"
                                                        >
                                                            {vacancyTagLabel(tag, t)}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                        <FeaturedSalary original={job.salary?.original} />
                                        <div className="text-text-secondary mt-auto flex items-center gap-2.5 border-t border-[#22222b] pt-4 text-[13px]">
                                            {job.match ? (
                                                <>
                                                    <ScoreChip category={job.match.category} />
                                                    <span>{t(job.match.reason)}</span>
                                                </>
                                            ) : (
                                                <Link href="/register" className="hover:text-foreground relative z-10 underline">
                                                    {t('Sign up to see your match')}
                                                </Link>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </section>
            )}

            {/* 02 · How matching works */}
            <section
                id="how-matching"
                aria-labelledby="how-matching-title"
                className="scroll-mt-24 border-y border-[#17171e] bg-[#0e0e13] px-6 py-24"
            >
                <div className="mx-auto flex max-w-[1200px] flex-col gap-12">
                    <div className="flex max-w-[640px] flex-col gap-3">
                        <span className={eyebrowClass}>{copy.howEyebrow}</span>
                        <h2 id="how-matching-title" className={sectionTitleClass}>
                            {copy.howTitle}
                        </h2>
                    </div>
                    <ol className="grid [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-5">
                        {steps.map((step) => (
                            <li key={step.number} className="bg-card flex flex-col gap-5 rounded-2xl border border-[#23232c] p-7">
                                <span className="num text-muted-foreground text-[13px] font-medium">{step.number}</span>
                                <StepIllustration mockup={step.mockup} />
                                <div className="flex flex-col gap-2">
                                    <h3 className="font-display text-xl font-semibold">{step.title}</h3>
                                    <p className="text-text-secondary text-[15px] leading-[1.6]">{step.body}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* 03 · For employers */}
            <section aria-labelledby="employers-title" className="px-6 py-24">
                <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-14">
                    <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
                        <span className={eyebrowClass}>{copy.employersEyebrow}</span>
                        <h2 id="employers-title" className={sectionTitleClass}>
                            {copy.employersTitle}
                        </h2>
                        <p className="text-text-secondary text-[17px] leading-[1.6]">{copy.employersLead}</p>
                        <ul className="text-text-secondary flex flex-col gap-3.5 text-[15px]">
                            {employerBullets(t).map((bullet) => (
                                <li key={bullet} className="flex items-center gap-3">
                                    <span className="bg-brand/12 text-brand flex size-6 shrink-0 items-center justify-center rounded-md">
                                        <Icon iconNode={Check} className="size-3.5" strokeWidth={3} />
                                    </span>
                                    {bullet}
                                </li>
                            ))}
                        </ul>
                        <div className="mt-2 flex flex-wrap gap-3">
                            <Button asChild variant="cta" className="h-14 rounded-xl px-7 text-[17px]">
                                <Link href="/register">{copy.postVacancy}</Link>
                            </Button>
                            <Button asChild variant="outline" className="h-14 rounded-xl border-[#2c2c36] bg-transparent px-6 text-base">
                                <Link href="/employer/vacancies">{copy.seePipeline}</Link>
                            </Button>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-3">
                        <div className="bg-card flex flex-col gap-3 rounded-[20px] border border-[#23232c] p-5" aria-label={copy.pipelinePreview}>
                            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 pb-2">
                                <span className="font-display text-[15px] font-semibold">{copy.pipelineTitle}</span>
                                <span className="text-muted-foreground font-mono text-xs font-medium">{copy.pipelineMeta}</span>
                            </div>
                            <ul className="flex flex-col gap-3">
                                {sample.map((row, index) => {
                                    const tone = avatarTone(index);

                                    return (
                                        <li key={row.name} className="bg-field flex items-center gap-3.5 rounded-xl border border-[#1f1f28] p-3.5">
                                            <span
                                                aria-hidden="true"
                                                className="flex size-9 shrink-0 items-center justify-center rounded-[9px] text-[13px] font-semibold"
                                                style={{ backgroundColor: tone.background, color: tone.color }}
                                            >
                                                {userInitials(row.name)}
                                            </span>
                                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                                <span className="truncate text-sm font-medium">
                                                    {row.name}
                                                    {row.guest && (
                                                        <span className="text-muted-foreground ml-1.5 rounded-[5px] border border-[#2c2c36] px-1.5 py-px text-[11px]">
                                                            {copy.guest}
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="text-muted-foreground truncate text-xs">{row.skills}</span>
                                            </div>
                                            <ScoreChip category={row.category} score={row.score} />
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                        <p className="text-muted-foreground px-1 text-xs">{copy.samplePreview}</p>
                    </div>
                </div>
            </section>

            {/* Browse by role */}
            <section aria-labelledby="roles-title" className="px-6 pb-24">
                <div className="bg-field mx-auto flex max-w-[1200px] flex-col gap-6 rounded-[20px] border border-[#23232c] p-10">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <h2 id="roles-title" className="font-display text-[26px] font-semibold tracking-[-0.02em]">
                            {copy.browseTitle}
                        </h2>
                        <span className="text-muted-foreground inline-flex items-center gap-2 text-sm">
                            <Icon iconNode={Languages} className="size-4" />
                            {copy.browseNote}
                        </span>
                    </div>
                    <ul className="flex flex-wrap gap-2.5">
                        {roleChips(t).map((chip) => (
                            <li key={chip.term}>
                                <Link href={chip.href} className={roleChipClass}>
                                    {chip.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* Support us */}
            <section aria-labelledby="support-title" className="px-6 pb-24">
                <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 rounded-[20px] border border-[#2a1c20] bg-[#140f12] px-10 py-8">
                    <div className="flex items-center gap-5">
                        <AppLogoMark aria-hidden="true" className="h-[39px] w-8 shrink-0" />
                        <div className="flex flex-col gap-1">
                            <h2 id="support-title" className="font-display text-[22px] font-semibold">
                                {copy.supportTitle}
                            </h2>
                            <p className="text-text-secondary text-[15px]">{copy.supportBody}</p>
                        </div>
                    </div>
                    <Button variant="outline" className="h-12 rounded-[10px] border-[#3a2a2f] bg-transparent px-[22px] text-[15px] font-semibold">
                        {copy.sponsor}
                    </Button>
                </div>
            </section>
        </main>
    );
}

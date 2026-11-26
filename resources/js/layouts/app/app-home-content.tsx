import BracketFrame from '@/components/bracket-frame';
import { Icon } from '@/components/icon';
import MatchBadge from '@/components/match-badge';
import MatchRing from '@/components/match-ring';
import ScopeBackdrop from '@/components/scope-backdrop';
import { Button } from '@/components/ui/button';
import { VacancySalary } from '@/components/vacancy-salary';
import { HOME_TRY_TERMS, homeSearchHref, matchingSteps, roleChips, samplePipeline, type FeaturedVacancy } from '@/lib/home-content';
import { useT } from '@/lib/i18n';
import { vacancyTagLabel } from '@/lib/labels';
import { Link, router, usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';

const chipClass =
    'text-muted-foreground hover:text-foreground hover:border-foreground/40 focus-visible:ring-ring/50 inline-flex cursor-pointer items-center rounded-full border px-3 py-1 text-sm transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]';

export default function AppHomeContent() {
    const { filters, featured = [] } = usePage<{ filters?: { search?: string | null }; featured?: FeaturedVacancy[] }>().props;
    const [search, setSearch] = useState<string>(filters?.search ?? '');
    const { t } = useT();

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
        <main className="mx-auto max-w-7xl px-4 py-[50px]">
            {/* Hero */}
            <ScopeBackdrop className="py-16 text-center sm:py-24">
                <h1 className="font-display text-4xl leading-tight font-semibold break-words sm:text-6xl sm:leading-[1.1]">
                    {t('finding the')} <span className="font-accent text-brand text-5xl italic sm:text-7xl">{t('right company')}</span>
                    <br />
                    {t('is easier than ever.')}
                </h1>

                <form className="mx-auto mt-12 w-full max-w-2xl" id="search-form" role="search" onSubmit={onSubmitForm}>
                    <BracketFrame className="block">
                        <div className="glass flex items-center gap-2 rounded-xl p-2">
                            <label htmlFor="home-search" className="sr-only">
                                {t('Search for any services...')}
                            </label>
                            <input
                                id="home-search"
                                type="text"
                                value={search}
                                placeholder={t('Search for any services...')}
                                onChange={(e) => setSearch(e.target.value)}
                                className="placeholder:text-muted-foreground text-foreground h-10 min-w-0 flex-1 bg-transparent px-3 text-base outline-none"
                            />
                            <Button type="submit" variant="cta" size="icon" aria-label={t('Search')}>
                                <Icon iconNode={Search} className="size-5" />
                            </Button>
                        </div>
                    </BracketFrame>
                </form>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                    <span className="text-muted-foreground text-sm">{t('Try')}</span>
                    {HOME_TRY_TERMS.map((term) => (
                        <Link key={term} href={homeSearchHref(term)} className={chipClass}>
                            {term}
                        </Link>
                    ))}
                </div>

                <p className="text-muted-foreground mx-auto mt-6 max-w-xl text-sm">
                    {t('Type a role, a skill or a few words. There are no filters to learn first.')}
                </p>
            </ScopeBackdrop>

            {/* Ranked for you */}
            {featured.length > 0 && (
                <section id="ranked" aria-labelledby="ranked-title" className="scroll-mt-24 py-[50px]">
                    <h2 id="ranked-title" className="font-display text-3xl font-semibold">
                        {t('Every vacancy, ranked for you')}
                    </h2>
                    <ul className="mt-8 grid gap-4 md:grid-cols-3">
                        {featured.map((job) => (
                            <li key={job.id} className="bg-card flex flex-col gap-3 rounded-xl border p-5" data-slot="featured-card">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3 className="text-lg font-semibold">
                                            <Link href={`/jobs/${job.slug}`} className="hover:underline">
                                                {job.title}
                                            </Link>
                                        </h3>
                                        <p className="text-muted-foreground text-sm">
                                            {job.company.name}
                                            {job.location ? ` · ${job.location}` : ''}
                                            {job.work_type ? ` · ${vacancyTagLabel(job.work_type, t)}` : ''}
                                        </p>
                                    </div>
                                    {job.match && <MatchRing score={job.match.score} category={job.match.category} aiScored={job.match.is_ai} />}
                                </div>
                                {job.match ? (
                                    <>
                                        <MatchBadge category={job.match.category} />
                                        <p className="text-muted-foreground text-sm">{t(job.match.reason)}</p>
                                    </>
                                ) : (
                                    <p className="text-muted-foreground text-sm">
                                        <Link href="/register" className="hover:text-foreground underline">
                                            {t('Sign up to see your match')}
                                        </Link>
                                    </p>
                                )}
                                <div className="mt-auto">
                                    <VacancySalary original={job.salary?.original} variant="compact" />
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* How matching works */}
            <section id="how-matching" aria-labelledby="how-matching-title" className="scroll-mt-24 py-[50px]">
                <h2 id="how-matching-title" className="font-display text-3xl font-semibold">
                    {t('How matching works')}
                </h2>
                <ol className="mt-8 grid gap-4 md:grid-cols-3">
                    {matchingSteps(t).map((step) => (
                        <li key={step.number} className="bg-card rounded-xl border p-6">
                            <span className="num text-brand text-sm font-semibold">{step.number}</span>
                            <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                            <p className="text-muted-foreground mt-2 text-sm">{step.body}</p>
                        </li>
                    ))}
                </ol>
            </section>

            {/* For employers */}
            <section aria-labelledby="employers-title" className="py-[50px]">
                <div className="grid items-center gap-8 md:grid-cols-2">
                    <div>
                        <h2 id="employers-title" className="font-display text-3xl font-semibold">
                            {t('Hire from a ranked list')}
                        </h2>
                        <p className="text-muted-foreground mt-3">
                            {t(
                                'Every applicant arrives with a match score and the reasons behind it. Move people through your pipeline without opening every CV first.',
                            )}
                        </p>
                        <Button asChild variant="cta" size="lg" className="mt-6">
                            <Link href="/register">{t('Post a vacancy')}</Link>
                        </Button>
                    </div>

                    <div className="bg-card rounded-xl border p-4" aria-label={t('Sample pipeline preview')}>
                        <p className="text-muted-foreground mb-3 text-xs font-medium tracking-wide uppercase">
                            {t('Sample preview, not real candidates')}
                        </p>
                        <ul className="divide-y">
                            {samplePipeline(t).map((row) => (
                                <li key={row.name} className="flex items-center gap-3 py-3">
                                    <MatchRing score={row.score} category={row.category} aiScored />
                                    <div className="min-w-0 flex-1">
                                        <div className="truncate text-sm font-medium">{row.name}</div>
                                        <div className="text-muted-foreground truncate text-xs">{row.role}</div>
                                    </div>
                                    <MatchBadge category={row.category} />
                                    <span className="text-muted-foreground hidden text-xs sm:inline">{row.stage}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* Browse by role */}
            <section aria-labelledby="roles-title" className="py-[50px]">
                <h2 id="roles-title" className="font-display text-3xl font-semibold">
                    {t('Browse by role')}
                </h2>
                <ul className="mt-6 flex flex-wrap gap-2">
                    {roleChips(t).map((chip) => (
                        <li key={chip.term}>
                            <Link href={chip.href} className={chipClass}>
                                {chip.label}
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>

            {/* Become sponsor button */}
            <div className="py-[50px] text-center">
                <div>{t('Support us')}</div>
                <Button variant="outline" size="lg" className="mt-3">
                    {t('Become a sponsor / hero')}
                </Button>
            </div>
        </main>
    );
}

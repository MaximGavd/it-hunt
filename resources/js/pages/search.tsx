import { AppFooter } from '@/components/app-footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import SimpleSelect from '@/components/simple-select';
import { Input } from '@/components/ui/input';
import AppHeaderLayout from '@/layouts/app/app-header-layout';
import { Head, Link, router } from '@inertiajs/react';
import { formatTag } from '@/lib/labels';
import { Search as SearchIcon } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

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
    relevance: number | null;
    published_at: string | null;
}

interface SearchProps {
    results: JobResult[];
    meta: { page: number; per_page: number; total: number; ai: boolean };
    suggestions: string[];
    applied_filters: Record<string, unknown> & { q?: string | null };
}

function salaryLabel(job: JobResult): string | null {
    if (job.salary_min == null && job.salary_max == null) return null;
    const cur = job.currency ?? '';
    if (job.salary_min != null && job.salary_max != null) return `${job.salary_min} – ${job.salary_max} ${cur}`;
    return `${job.salary_min ?? job.salary_max} ${cur}`;
}

export default function Search({ results, meta, suggestions, applied_filters }: SearchProps) {
    const [q, setQ] = useState<string>((applied_filters.q as string) ?? '');
    const [seniority, setSeniority] = useState<string>((applied_filters.seniority as string) ?? '');
    const [workType, setWorkType] = useState<string>((applied_filters.work_type as string) ?? '');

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
            <Head title="Find IT jobs" />
            <AppHeaderLayout />
            <main className="mx-auto min-h-[90vh] w-full max-w-5xl px-4 py-[var(--spacing-body-y)]">
                <h1 className="text-2xl font-semibold">Find your next IT job</h1>

                <form onSubmit={submit} className="mt-6 flex flex-wrap items-center gap-3" role="search" aria-label="Job search">
                    <div className="relative min-w-64 flex-1">
                        <SearchIcon
                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden
                        />
                        <Input
                            type="search"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Try “React”, “DevOps”, “QA”…"
                            className="pl-9"
                            aria-label="Search jobs"
                        />
                    </div>

                    <SimpleSelect
                        ariaLabel="Seniority"
                        value={seniority}
                        onChange={setSeniority}
                        options={[
                            { value: '', label: 'Any seniority' },
                            { value: 'junior', label: 'Junior' },
                            { value: 'mid', label: 'Mid' },
                            { value: 'senior', label: 'Senior' },
                            { value: 'lead', label: 'Lead' },
                        ]}
                    />

                    <SimpleSelect
                        ariaLabel="Work type"
                        value={workType}
                        onChange={setWorkType}
                        options={[
                            { value: '', label: 'Any work type' },
                            { value: 'remote', label: 'Remote' },
                            { value: 'hybrid', label: 'Hybrid' },
                            { value: 'office', label: 'Office' },
                        ]}
                    />

                    <Button type="submit" variant="cta" size="default">
                        Search
                    </Button>
                    <Button type="button" variant="ghost" onClick={reset}>
                        Reset
                    </Button>
                </form>

                <div className="mt-2 text-sm text-muted-foreground" aria-live="polite">
                    {meta.total} {meta.total === 1 ? 'job' : 'jobs'} found
                    {!meta.ai && meta.total > 0 && <span className="ml-2">(keyword match)</span>}
                </div>

                <div className="mt-6 grid gap-4">
                    {results.map((job) => (
                        <Link
                            key={job.id}
                            href={`/jobs/${job.slug}`}
                            className="group rounded-xl border p-5 shadow-xs transition-colors duration-200 ease-in-out hover:border-foreground/50 hover:text-foreground"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <h2 className="text-lg font-semibold group-hover:underline">{job.title}</h2>
                                    <p className="text-sm text-muted-foreground">
                                        {job.company.name}
                                        {job.location ? ` · ${job.location}` : ''}
                                        {job.work_type ? ` · ${formatTag(job.work_type)}` : ''}
                                    </p>
                                </div>
                                {salaryLabel(job) && <div className="text-sm font-semibold">{salaryLabel(job)}</div>}
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                                {job.seniority && <Badge variant="secondary">{formatTag(job.seniority)}</Badge>}
                                {[...new Set([...(job.required_skills ?? []), ...(job.technologies ?? [])])].slice(0, 6).map((t) => (
                                    <Badge key={t} variant="outline">
                                        {t}
                                    </Badge>
                                ))}
                            </div>
                        </Link>
                    ))}
                </div>

                {meta.total === 0 && (
                    <div className="mt-10 rounded-xl border p-8 text-center">
                        <p className="font-medium">No jobs matched your search.</p>
                        {suggestions.length > 0 && (
                            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                                <span className="text-sm text-muted-foreground">Try:</span>
                                {suggestions.map((s) => (
                                    <button
                                        key={s}
                                        type="button"
                                        onClick={() => {
                                            setQ(s);
                                            router.get('/jobs', { q: s }, { preserveState: true, replace: true });
                                        }}
                                        className="rounded-full border px-3 py-1 text-sm hover:bg-accent"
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
                                Previous
                            </Button>
                        )}
                        {meta.page * meta.per_page < meta.total && (
                            <Button
                                variant="outline"
                                onClick={() => router.get('/jobs', { ...applied_filters, page: meta.page + 1 }, { preserveState: true })}
                            >
                                Next
                            </Button>
                        )}
                    </div>
                )}
            </main>
            <AppFooter />
        </>
    );
}

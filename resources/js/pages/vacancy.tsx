import { AppFooter } from '@/components/app-footer';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppHeaderLayout from '@/layouts/app/app-header-layout';
import { type SharedData } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
import { formatTag } from '@/lib/labels';
import { BadgeCheck, LoaderCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

interface VacancyProps {
    vacancy: {
        id: number;
        slug: string;
        title: string;
        description: string;
        required_skills: string[];
        technologies: string[];
        seniority: string | null;
        languages: string[];
        salary_min: number | null;
        salary_max: number | null;
        currency: string | null;
        work_type: string | null;
        employment_type: string | null;
        location: string | null;
        status: string;
        published_at: string | null;
    };
    company: { name: string | null; slug: string | null; size: string | null; verified: boolean };
    alreadyApplied: boolean;
    canApply: boolean;
    isCandidate: boolean;
}

export default function Vacancy({ vacancy, company, alreadyApplied, canApply, isCandidate }: VacancyProps) {
    const { auth, flash } = usePage<SharedData & { flash?: { success?: string } }>().props;
    const isGuest = !auth?.user;

    const { data, setData, post, processing, errors } = useForm<{
        guest_name: string;
        guest_email: string;
        resume: File | null;
        cover_note: string;
    }>({
        guest_name: '',
        guest_email: '',
        resume: null,
        cover_note: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(`/vacancies/${vacancy.id}/apply`, { preserveScroll: true, forceFormData: true });
    };

    const salary =
        vacancy.salary_min != null && vacancy.salary_max != null
            ? `${vacancy.salary_min} – ${vacancy.salary_max} ${vacancy.currency ?? ''}`
            : null;

    return (
        <>
            <Head title={vacancy.title} />
            <AppHeaderLayout />
            <main className="mx-auto min-h-[90vh] w-full max-w-4xl px-4 py-[var(--spacing-body-y)]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-semibold">{vacancy.title}</h1>
                        <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
                            {company.name}
                            {company.verified && (
                                <span className="inline-flex items-center gap-0.5 text-sm" title="Verified company">
                                    <BadgeCheck className="size-4 text-green-600" aria-hidden />
                                    <span className="sr-only">Verified company</span>
                                </span>
                            )}
                            {vacancy.location ? ` · ${vacancy.location}` : ''}
                        </p>
                    </div>
                    {salary && <div className="text-xl font-semibold">{salary}</div>}
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                    {vacancy.status === 'closed' && <Badge variant="destructive">Closed</Badge>}
                    {vacancy.seniority && <Badge variant="secondary">{formatTag(vacancy.seniority)}</Badge>}
                    {vacancy.work_type && <Badge variant="secondary">{formatTag(vacancy.work_type)}</Badge>}
                    {vacancy.employment_type && <Badge variant="secondary">{formatTag(vacancy.employment_type)}</Badge>}
                    {[...new Set([...(vacancy.required_skills ?? []), ...(vacancy.technologies ?? [])])].map((t) => (
                        <Badge key={t} variant="outline">
                            {t}
                        </Badge>
                    ))}
                </div>

                <article className="prose prose-neutral dark:prose-invert mt-8 max-w-none whitespace-pre-line">{vacancy.description}</article>

                {vacancy.languages.length > 0 && (
                    <p className="mt-4 text-sm text-muted-foreground">Languages: {vacancy.languages.join(', ')}</p>
                )}

                {/* ── Apply section ─────────────────────────────────────────────── */}
                <section className="mt-10 rounded-xl border p-6" aria-label="Apply">
                    {flash?.success && (
                        <p className="mb-4 rounded-md bg-green-50 p-3 text-sm font-medium text-green-700 dark:bg-green-950 dark:text-green-300">
                            {flash.success}
                        </p>
                    )}

                    {vacancy.status === 'closed' && (
                        <p className="text-muted-foreground">This position is closed and no longer accepts applications.</p>
                    )}

                    {alreadyApplied && vacancy.status !== 'closed' && (
                        <p className="font-medium">You have already applied to this vacancy. 🎉</p>
                    )}

                    {canApply && !isCandidate && (
                        <p className="text-muted-foreground">Employer accounts cannot apply to vacancies.</p>
                    )}

                    {canApply && isCandidate && (
                        <form onSubmit={submit} className="grid gap-4">
                            <h2 className="text-lg font-semibold">{isGuest ? 'Apply as a guest' : 'Apply now'}</h2>

                            {isGuest && (
                                <>
                                    <p className="text-sm text-muted-foreground">
                                        No account needed — just your email and resume.
                                    </p>
                                    <div className="grid gap-2 sm:grid-cols-2 sm:gap-4">
                                        <div className="grid gap-2">
                                            <Label htmlFor="guest_name">Your name</Label>
                                            <Input
                                                id="guest_name"
                                                required
                                                value={data.guest_name}
                                                onChange={(e) => setData('guest_name', e.target.value)}
                                                placeholder="Full name"
                                            />
                                            <InputError message={errors.guest_name} />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="guest_email">Email</Label>
                                            <Input
                                                id="guest_email"
                                                type="email"
                                                required
                                                value={data.guest_email}
                                                onChange={(e) => setData('guest_email', e.target.value)}
                                                placeholder="you@example.com"
                                            />
                                            <InputError message={errors.guest_email} />
                                        </div>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="resume">Resume (PDF, DOC, DOCX or TXT)</Label>
                                        <Input
                                            id="resume"
                                            type="file"
                                            required
                                            accept=".pdf,.doc,.docx,.txt"
                                            onChange={(e) => setData('resume', e.target.files?.[0] ?? null)}
                                        />
                                        <InputError message={errors.resume} />
                                    </div>
                                </>
                            )}

                            <div className="grid gap-2">
                                <Label htmlFor="cover_note">Message (optional)</Label>
                                <textarea
                                    id="cover_note"
                                    value={data.cover_note}
                                    onChange={(e) => setData('cover_note', e.target.value)}
                                    rows={3}
                                    className="rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    placeholder="A short note to the employer…"
                                />
                                <InputError message={errors.cover_note} />
                            </div>

                            <InputError message={(errors as Record<string, string>).apply} />

                            <div>
                                <Button type="submit" variant="cta" size="lg" disabled={processing}>
                                    {processing && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
                                    {isGuest ? 'Apply — no account needed' : 'Apply now'}
                                </Button>
                            </div>
                        </form>
                    )}
                </section>
            </main>
            <AppFooter />
        </>
    );
}

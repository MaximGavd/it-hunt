import { AppFooter } from '@/components/app-footer';
import InputError from '@/components/input-error';
import { TranslatedText } from '@/components/translated-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VacancySalary } from '@/components/vacancy-salary';
import AppHeaderLayout from '@/layouts/app/app-header-layout';
import { type TranslatedField } from '@/lib/content-translation';
import { useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { vacancyTagLabel } from '@/lib/labels';
import { type SalaryOriginal } from '@/lib/use-display-salary';
import { type SharedData } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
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
        salary: { original: SalaryOriginal } | null;
        work_type: string | null;
        employment_type: string | null;
        location: string | null;
        status: string;
        published_at: string | null;
    };
    company: { name: string | null; slug: string | null; size: string | null; verified: boolean };
    /** Cached machine translations that came with the page; `null` = none yet (spec 005). */
    translated: { title: TranslatedField | null; description: TranslatedField | null };
    alreadyApplied: boolean;
    canApply: boolean;
    isCandidate: boolean;
}

export default function Vacancy({ vacancy, company, translated, alreadyApplied, canApply, isCandidate }: VacancyProps) {
    const { auth, flash } = usePage<SharedData & { flash?: { success?: string } }>().props;
    const isGuest = !auth?.user;
    const { t } = useT();

    const { data, setData, post, processing, errors, clearErrors } = useForm<{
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

    useResetErrorsOnLocaleChange({ clearErrors });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(`/vacancies/${vacancy.id}/apply`, { preserveScroll: true, forceFormData: true });
    };

    return (
        <>
            <Head title={vacancy.title} />
            <AppHeaderLayout />
            <main className="mx-auto min-h-[90vh] w-full max-w-4xl px-4 py-[var(--spacing-body-y)]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <TranslatedText
                            as="h1"
                            fieldKey={`vacancy:${vacancy.id}:title`}
                            original={vacancy.title}
                            hit={translated.title}
                            className="text-3xl font-semibold"
                        />
                        <p className="text-muted-foreground mt-1 flex items-center gap-1.5">
                            {company.name}
                            {company.verified && (
                                <span className="inline-flex items-center gap-0.5 text-sm" title={t('Verified company')}>
                                    <BadgeCheck className="size-4 text-green-600" aria-hidden />
                                    <span className="sr-only">{t('Verified company')}</span>
                                </span>
                            )}
                            {vacancy.location ? ` · ${vacancy.location}` : ''}
                        </p>
                    </div>
                    <VacancySalary original={vacancy.salary?.original} />
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                    {vacancy.status === 'closed' && <Badge variant="destructive">{t('Closed')}</Badge>}
                    {vacancy.seniority && <Badge variant="secondary">{vacancyTagLabel(vacancy.seniority, t)}</Badge>}
                    {vacancy.work_type && <Badge variant="secondary">{vacancyTagLabel(vacancy.work_type, t)}</Badge>}
                    {vacancy.employment_type && <Badge variant="secondary">{vacancyTagLabel(vacancy.employment_type, t)}</Badge>}
                    {[...new Set([...(vacancy.required_skills ?? []), ...(vacancy.technologies ?? [])])].map((tag) => (
                        <Badge key={tag} variant="outline">
                            {tag}
                        </Badge>
                    ))}
                </div>

                <div className="mt-8">
                    <TranslatedText
                        as="article"
                        fieldKey={`vacancy:${vacancy.id}:description`}
                        original={vacancy.description}
                        hit={translated.description}
                        className="prose prose-neutral dark:prose-invert max-w-none whitespace-pre-line"
                        labelFirst
                        announce={translated.title !== null}
                    />
                </div>

                {vacancy.languages.length > 0 && (
                    <p className="text-muted-foreground mt-4 text-sm">{t('Languages: :languages', { languages: vacancy.languages.join(', ') })}</p>
                )}

                {/* ── Apply section ─────────────────────────────────────────────── */}
                <section className="mt-10 rounded-xl border p-6" aria-label={t('Apply')}>
                    {flash?.success && (
                        <p className="mb-4 rounded-md bg-green-50 p-3 text-sm font-medium text-green-700 dark:bg-green-950 dark:text-green-300">
                            {flash.success}
                        </p>
                    )}

                    {vacancy.status === 'closed' && (
                        <p className="text-muted-foreground">{t('This position is closed and no longer accepts applications.')}</p>
                    )}

                    {alreadyApplied && vacancy.status !== 'closed' && (
                        <p className="font-medium">{t('You have already applied to this vacancy.')} 🎉</p>
                    )}

                    {canApply && !isCandidate && <p className="text-muted-foreground">{t('Employer accounts cannot apply to vacancies.')}</p>}

                    {canApply && isCandidate && (
                        <form onSubmit={submit} className="grid gap-4">
                            <h2 className="text-lg font-semibold">{isGuest ? t('Apply as a guest') : t('Apply now')}</h2>

                            {isGuest && (
                                <>
                                    <p className="text-muted-foreground text-sm">{t('No account needed — just your email and resume.')}</p>
                                    <div className="grid gap-2 sm:grid-cols-2 sm:gap-4">
                                        <div className="grid gap-2">
                                            <Label htmlFor="guest_name">{t('Your name')}</Label>
                                            <Input
                                                id="guest_name"
                                                required
                                                value={data.guest_name}
                                                onChange={(e) => setData('guest_name', e.target.value)}
                                                placeholder={t('Full name')}
                                            />
                                            <InputError message={errors.guest_name} />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="guest_email">{t('Email')}</Label>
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
                                        <Label htmlFor="resume">{t('Resume (PDF, DOC, DOCX or TXT)')}</Label>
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
                                <Label htmlFor="cover_note">{t('Message (optional)')}</Label>
                                <textarea
                                    id="cover_note"
                                    value={data.cover_note}
                                    onChange={(e) => setData('cover_note', e.target.value)}
                                    rows={3}
                                    className="border-input bg-background focus-visible:ring-ring/50 rounded-md border px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                                    placeholder={t('A short note to the employer…')}
                                />
                                <InputError message={errors.cover_note} />
                            </div>

                            <InputError message={(errors as Record<string, string>).apply} />

                            <div>
                                {/* Longer ro/ru labels wrap inside the card instead of widening the form (FR-401). */}
                                <Button
                                    type="submit"
                                    variant="cta"
                                    size="lg"
                                    disabled={processing}
                                    className="h-auto min-h-10 py-2 whitespace-normal"
                                >
                                    {processing && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
                                    {isGuest ? t('Apply — no account needed') : t('Apply now')}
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

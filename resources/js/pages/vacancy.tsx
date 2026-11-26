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
import { useFormat, useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { companyInitials } from '@/lib/search-filters';
import { type SalaryOriginal } from '@/lib/use-display-salary';
import { headerTags, skillMarks, type SkillMatch } from '@/lib/vacancy-detail';
import { type SharedData } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
import { BadgeCheck, Check, LoaderCircle, Minus } from 'lucide-react';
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
    /** The signed-in candidate's match (spec 009); `null` for a guest, an employer and a candidate without a profile. */
    match?: SkillMatch | null;
    alreadyApplied: boolean;
    canApply: boolean;
    isCandidate: boolean;
}

export default function Vacancy({ vacancy, company, translated, match = null, alreadyApplied, canApply, isCandidate }: VacancyProps) {
    const { auth, flash } = usePage<SharedData & { flash?: { success?: string } }>().props;
    const isGuest = !auth?.user;
    const { t } = useT();
    const format = useFormat();
    const tags = headerTags(vacancy, t);
    const primaryTagCount = [vacancy.seniority, vacancy.work_type, vacancy.employment_type].filter(Boolean).length;
    const skills = skillMarks(vacancy.required_skills, match);
    const posted = vacancy.published_at ? format.date(vacancy.published_at, { day: 'numeric', month: 'short' }) : '';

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
            <main className="mx-auto min-h-[90vh] w-full max-w-6xl px-4 py-[var(--spacing-body-y)]">
                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
                    <div className="grid min-w-0 gap-6">
                        {/* ── Header card ───────────────────────────────────────── */}
                        <header className="bg-card flex gap-4 rounded-xl border p-6">
                            <div
                                aria-hidden
                                className="bg-muted text-muted-foreground flex size-14 shrink-0 items-center justify-center rounded-xl text-lg font-semibold"
                            >
                                {companyInitials(company.name)}
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col gap-3">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div className="min-w-0">
                                        <TranslatedText
                                            as="h1"
                                            fieldKey={`vacancy:${vacancy.id}:title`}
                                            original={vacancy.title}
                                            hit={translated.title}
                                            className="font-display text-2xl font-semibold sm:text-3xl"
                                        />
                                        <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-1.5 text-sm">
                                            <span>{company.name}</span>
                                            {company.verified && (
                                                <span className="inline-flex items-center" title={t('Verified company')}>
                                                    <BadgeCheck className="text-success size-4" aria-hidden />
                                                    <span className="sr-only">{t('Verified company')}</span>
                                                </span>
                                            )}
                                            {vacancy.location ? <span>· {vacancy.location}</span> : null}
                                            {posted ? <span>· {t('Posted :date', { date: posted })}</span> : null}
                                        </p>
                                    </div>
                                    {vacancy.salary && (
                                        <div className="sm:text-right">
                                            <VacancySalary original={vacancy.salary.original} />
                                            <p className="text-muted-foreground text-xs">{t('per month')}</p>
                                        </div>
                                    )}
                                </div>

                                <ul className="flex flex-wrap gap-1.5" aria-label={t('Tags')}>
                                    {vacancy.status === 'closed' && (
                                        <li>
                                            <Badge variant="destructive">{t('Closed')}</Badge>
                                        </li>
                                    )}
                                    {tags.map((tag, index) => (
                                        <li key={tag}>
                                            <Badge variant={index < primaryTagCount ? 'secondary' : 'outline'}>{tag}</Badge>
                                        </li>
                                    ))}
                                </ul>

                                {vacancy.languages.length > 0 && (
                                    <p className="text-muted-foreground text-sm">
                                        {t('Languages: :languages', { languages: vacancy.languages.join(', ') })}
                                    </p>
                                )}
                            </div>
                        </header>

                        {/* ── Description ───────────────────────────────────────── */}
                        <section className="bg-card rounded-xl border p-6" aria-labelledby="vacancy-description-title">
                            <h2 id="vacancy-description-title" className="font-display mb-3 text-lg font-semibold">
                                {t('About the role')}
                            </h2>
                            <TranslatedText
                                as="article"
                                fieldKey={`vacancy:${vacancy.id}:description`}
                                original={vacancy.description}
                                hit={translated.description}
                                className="prose prose-neutral dark:prose-invert max-w-none whitespace-pre-line"
                                labelFirst
                                announce={translated.title !== null}
                            />
                        </section>

                        {/* ── Requirements ──────────────────────────────────────── */}
                        {skills.length > 0 && (
                            <section className="bg-card rounded-xl border p-6" aria-labelledby="vacancy-requirements-title">
                                <h2 id="vacancy-requirements-title" className="font-display mb-3 text-lg font-semibold">
                                    {t('Required skills')}
                                </h2>
                                <ul className="flex flex-wrap gap-2">
                                    {skills.map((skill) => (
                                        <li key={skill.label} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm">
                                            <span className="font-medium">{skill.label}</span>
                                            {skill.state === 'have' && (
                                                <span className="text-success inline-flex items-center gap-1 text-xs font-medium">
                                                    <Check className="size-3.5" aria-hidden />
                                                    {t('You have it')}
                                                </span>
                                            )}
                                            {skill.state === 'lack' && (
                                                <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                                                    <Minus className="size-3.5" aria-hidden />
                                                    {t('Not on your profile')}
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        {/* ── Company ───────────────────────────────────────────── */}
                        {company.name && (
                            <section className="bg-card rounded-xl border p-6" aria-labelledby="vacancy-company-title">
                                <h2 id="vacancy-company-title" className="font-display mb-3 text-lg font-semibold">
                                    {t('About the company')}
                                </h2>
                                <div className="flex items-center gap-4">
                                    <div
                                        aria-hidden
                                        className="bg-muted text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded-lg text-sm font-semibold"
                                    >
                                        {companyInitials(company.name)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="flex items-center gap-1.5 font-medium">
                                            <span>{company.name}</span>
                                            {company.verified && (
                                                <span className="inline-flex items-center" title={t('Verified company')}>
                                                    <BadgeCheck className="text-success size-4" aria-hidden />
                                                    <span className="sr-only">{t('Verified company')}</span>
                                                </span>
                                            )}
                                        </p>
                                        {company.size && (
                                            <p className="text-muted-foreground text-sm">{t('Company size: :size', { size: company.size })}</p>
                                        )}
                                    </div>
                                </div>
                            </section>
                        )}
                    </div>

                    <div className="grid gap-6 lg:sticky lg:top-24">
                        {/* ── Apply section ─────────────────────────────────────────────── */}
                        <section className="rounded-xl border p-6" aria-label={t('Apply')}>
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
                    </div>
                </div>
            </main>
            <AppFooter />
        </>
    );
}

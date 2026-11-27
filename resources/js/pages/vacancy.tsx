import { AppFooter } from '@/components/app-footer';
import FactorBars from '@/components/factor-bars';
import FileDrop from '@/components/file-drop';
import InputError from '@/components/input-error';
import MatchRing from '@/components/match-ring';
import { TranslatedText } from '@/components/translated-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VacancySalary } from '@/components/vacancy-salary';
import AppHeaderLayout from '@/layouts/app/app-header-layout';
import { type TranslatedField } from '@/lib/content-translation';
import { relativeTime } from '@/lib/dashboard';
import { companyTone } from '@/lib/home-content';
import { useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { categoryColor, matchCategoryLabel, vacancyTagLabel } from '@/lib/labels';
import { companyInitials } from '@/lib/search-filters';
import { copyText, vacancyPageUrl } from '@/lib/share-link';
import { type SalaryOriginal } from '@/lib/use-display-salary';
import {
    applyPanelState,
    boardTags,
    conditionGroups,
    factorNotes,
    skillMarks,
    vacancyTermRows,
    type FactorMatch,
    type SkillState,
    type VacancyConditions,
    type VacancyTerms,
} from '@/lib/vacancy-detail';
import { type SharedData } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Check, CircleCheck, FileText, LoaderCircle, Share } from 'lucide-react';
import { FormEventHandler, useEffect, useRef, useState } from 'react';

interface VacancyMatch extends FactorMatch {
    score: number;
    category: string;
    reason: string;
    is_ai: boolean;
}

interface SimilarJob {
    id: number;
    slug: string;
    title: string;
    company: { name: string | null; verified: boolean };
    location: string | null;
    seniority: string | null;
    work_type: string | null;
    required_skills: string[];
    technologies: string[];
    salary: { original: SalaryOriginal } | null;
    published_at: string | null;
}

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
        /** Pilot terms (spec 028); every `null` is "not stated". */
        terms?: VacancyTerms | null;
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
    match?: VacancyMatch | null;
    /** Terms checked against the signed-in candidate's saved profile (spec 028); `null` for a guest, an employer and a candidate without a profile. */
    conditions?: VacancyConditions | null;
    /** Up to three other published vacancies that share the most required skills (spec 012). */
    similar?: SimilarJob[];
    alreadyApplied: boolean;
    canApply: boolean;
    isCandidate: boolean;
}

/** Card of the Vacancy board: surface, 1 px border, 20 px radius. */
const card = 'rounded-[20px] border border-[#23232c] bg-[#131319]';
const sectionTitle = 'font-display text-xl font-semibold';
const fieldClass =
    'h-12 rounded-[10px] border-[#262630] bg-[#0f0f14] px-4 text-[15px] shadow-none placeholder:text-[#7e7e8a] hover:border-[#3a3a46] md:text-[15px]';
const labelClass = 'text-sm leading-normal text-[#c9c9d1]';

const skillChip: Record<SkillState, string> = {
    have: 'border-[rgba(45,212,164,0.28)] bg-[rgba(45,212,164,0.08)] text-[#e4e4e9]',
    lack: 'border-[#34343f] bg-transparent text-[#9a9aa6]',
    unknown: 'border-[#1c1c25] bg-[#1c1c25] text-[#e4e4e9]',
};

function Separator() {
    return (
        <span aria-hidden="true" className="text-[#4a4a55]">
            ·
        </span>
    );
}

function SimilarJobCard({ job }: { job: SimilarJob }) {
    const { t } = useT();
    const workType = job.work_type ? vacancyTagLabel(job.work_type, t) : null;

    return (
        <li className="group relative flex flex-col gap-2.5 rounded-2xl border border-[#23232c] bg-[#131319] p-5 transition-colors duration-200 ease-in-out hover:border-[#4a4a57]">
            <span className="text-[13px] text-[#9a9aa6]">{job.company.name}</span>
            <h3 className="font-display text-[17px] font-semibold text-[#ececf0] transition-colors duration-200 ease-in-out group-hover:text-white">
                <Link href={`/jobs/${job.slug}`} className="after:absolute after:inset-0">
                    {job.title}
                </Link>
            </h3>
            {job.salary || workType ? (
                <div className="flex flex-wrap items-center gap-x-1.5 text-sm text-[#b4b4be]">
                    {job.salary && <VacancySalary original={job.salary.original} variant="line" />}
                    {job.salary && workType ? <Separator /> : null}
                    {workType ? <span>{workType}</span> : null}
                </div>
            ) : null}
        </li>
    );
}

export default function Vacancy({
    vacancy,
    company,
    translated,
    match = null,
    conditions = null,
    similar = [],
    alreadyApplied,
    canApply,
    isCandidate,
}: VacancyProps) {
    const { auth, flash } = usePage<SharedData & { flash?: { success?: string } }>().props;
    const isGuest = !auth?.user;
    const { t, locale } = useT();
    const tags = boardTags(vacancy, t);
    const skills = skillMarks(vacancy.required_skills, match);
    const showLegend = skills.some((skill) => skill.state !== 'unknown');
    const panel = applyPanelState({ status: vacancy.status, alreadyApplied, canApply, isCandidate, isGuest });
    const notes = factorNotes(vacancy, match, t);
    const fitGroups = conditionGroups(conditions, t);
    const termRows = vacancyTermRows({ salary: vacancy.salary, terms: vacancy.terms }, t);
    const posted = vacancy.published_at ? relativeTime(vacancy.published_at, new Date(), locale) : '';
    const tone = companyTone(company.name);
    const companySize = company.size ? t(':size people', { size: company.size.replace('-', '–') }) : '';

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

    const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed'>('idle');
    const shareTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(shareTimer.current), []);

    const share = async () => {
        const ok = await copyText(vacancyPageUrl(window.location.origin, vacancy.slug), navigator);
        setShareState(ok ? 'copied' : 'failed');
        clearTimeout(shareTimer.current);
        shareTimer.current = setTimeout(() => setShareState('idle'), 3000);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(`/vacancies/${vacancy.id}/apply`, { preserveScroll: true, forceFormData: true });
    };

    const message = (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor="cover_note" className={labelClass}>
                {t('Message (optional)')}
            </Label>
            <textarea
                id="cover_note"
                value={data.cover_note}
                onChange={(e) => setData('cover_note', e.target.value)}
                rows={3}
                className="focus-visible:ring-ring/50 resize-y rounded-[10px] border border-[#262630] bg-[#0f0f14] px-4 py-3 text-[15px] leading-normal text-[#f4f4f6] transition-colors duration-200 ease-in-out outline-none placeholder:text-[#7e7e8a] hover:border-[#3a3a46] focus-visible:ring-[3px]"
                placeholder={t('A short note to the employer…')}
            />
            <InputError message={errors.cover_note} />
        </div>
    );

    const applyButton = (label: string) => (
        <Button type="submit" variant="cta" size="xl" disabled={processing} className="h-auto min-h-14 w-full py-2 text-[17px] whitespace-normal">
            {processing && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
            {label}
        </Button>
    );

    return (
        <>
            <Head title={vacancy.title} />
            <AppHeaderLayout />
            <main className="mx-auto min-h-[90vh] w-full max-w-[1200px] px-6 py-[var(--spacing-body-y)]">
                <div className="flex flex-col gap-7">
                    <nav aria-label={t('Breadcrumb')} className="flex items-center gap-2 text-sm">
                        <Link href="/jobs" className="text-[#8b8b96] transition-colors duration-200 ease-in-out hover:text-white">
                            {t('Jobs')}
                        </Link>
                        <span aria-hidden="true" className="text-[#4a4a55]">
                            /
                        </span>
                        <span aria-current="page" className="text-[#c9c9d1]">
                            {vacancy.title}
                        </span>
                    </nav>

                    <div className="flex flex-wrap items-start gap-7">
                        {/* ── Main column ───────────────────────────────────────── */}
                        <article className="flex min-w-0 flex-[999_1_620px] flex-col gap-6">
                            <header className={`${card} flex flex-col gap-6 p-8`}>
                                <div className="flex flex-wrap items-start gap-5">
                                    <span
                                        aria-hidden="true"
                                        className="font-display flex size-[72px] shrink-0 items-center justify-center rounded-2xl text-2xl font-semibold"
                                        style={{ backgroundColor: tone.background, color: tone.color }}
                                    >
                                        {companyInitials(company.name)}
                                    </span>
                                    <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2">
                                        <TranslatedText
                                            as="h1"
                                            fieldKey={`vacancy:${vacancy.id}:title`}
                                            original={vacancy.title}
                                            hit={translated.title}
                                            className="font-display text-[clamp(28px,3.4vw,40px)] leading-[1.1] font-semibold tracking-[-0.025em]"
                                        />
                                        <div className="flex flex-wrap items-center gap-2.5 text-[15px] text-[#b4b4be]">
                                            <a href="#company" className="font-medium text-[#f4f4f6] hover:text-white">
                                                {company.name}
                                            </a>
                                            {company.verified && (
                                                <span className="text-success inline-flex items-center gap-1 text-[13px]">
                                                    <Check className="size-[13px]" strokeWidth={3} aria-hidden />
                                                    {t('Verified company')}
                                                </span>
                                            )}
                                            {vacancy.location ? (
                                                <>
                                                    <Separator />
                                                    <span>{vacancy.location}</span>
                                                </>
                                            ) : null}
                                            {posted ? (
                                                <>
                                                    <Separator />
                                                    <span className="text-[#8b8b96]">{t('Posted :date', { date: posted })}</span>
                                                </>
                                            ) : null}
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={share}
                                            aria-label={t('Share job')}
                                            className="size-11 rounded-[10px] border-[#2c2c36] bg-transparent text-[#c9c9d1] shadow-none hover:border-[#45454f] hover:bg-[#1c1c25] hover:text-[#c9c9d1]"
                                        >
                                            {shareState === 'copied' ? (
                                                <Check className="size-[18px]" aria-hidden />
                                            ) : (
                                                <Share className="size-[18px]" aria-hidden />
                                            )}
                                        </Button>
                                        <p role="status" className="text-xs text-[#8b8b96]">
                                            {shareState === 'copied' ? t('Link copied') : shareState === 'failed' ? t('Could not copy the link') : ''}
                                        </p>
                                    </div>
                                </div>

                                {tags.primary.length > 0 || tags.stack.length > 0 || vacancy.status === 'closed' || vacancy.languages.length > 0 ? (
                                    <div className="flex flex-col gap-3">
                                        {tags.primary.length > 0 || tags.stack.length > 0 || vacancy.status === 'closed' ? (
                                            <ul className="flex flex-wrap gap-2" aria-label={t('Tags')}>
                                                {vacancy.status === 'closed' && (
                                                    <li>
                                                        <Badge variant="destructive">{t('Closed')}</Badge>
                                                    </li>
                                                )}
                                                {tags.primary.map((tag) => (
                                                    <li
                                                        key={`primary:${tag}`}
                                                        className="inline-flex h-[30px] items-center rounded-[7px] bg-[#1c1c25] px-3 text-sm text-[#e4e4e9]"
                                                    >
                                                        {tag}
                                                    </li>
                                                ))}
                                                {tags.stack.map((tag) => (
                                                    <li
                                                        key={`stack:${tag}`}
                                                        className="inline-flex h-[30px] items-center rounded-[7px] border border-[#2c2c36] px-3 text-sm text-[#b4b4be]"
                                                    >
                                                        {tag}
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : null}
                                        {vacancy.languages.length > 0 && (
                                            <p className="text-sm text-[#b4b4be]">
                                                <span className="text-[#8b8b96]">{t('Languages:')}</span> {vacancy.languages.join(', ')}
                                            </p>
                                        )}
                                    </div>
                                ) : null}

                                {vacancy.salary && <VacancySalary original={vacancy.salary.original} variant="hero" />}
                            </header>

                            <section aria-labelledby="vacancy-description-title" className={`${card} flex flex-col gap-7 p-8`}>
                                <div className="flex flex-col gap-3">
                                    <h2 id="vacancy-description-title" className={sectionTitle}>
                                        {t('About the role')}
                                    </h2>
                                    <TranslatedText
                                        as="div"
                                        fieldKey={`vacancy:${vacancy.id}:description`}
                                        original={vacancy.description}
                                        hit={translated.description}
                                        className="text-base leading-[1.7] whitespace-pre-line text-[#c9c9d1]"
                                        labelFirst
                                        announce={translated.title !== null}
                                    />
                                </div>

                                {skills.length > 0 && (
                                    <div className="flex flex-col gap-3.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <h2 className={sectionTitle}>{t('Required skills')}</h2>
                                            {showLegend && (
                                                <span aria-hidden="true" className="text-[13px] text-[#8b8b96]">
                                                    <span className="text-success">●</span> {t('you have it')}
                                                    <span className="ml-2.5 text-[#6e6e7a]">○</span> {t('not on your profile')}
                                                </span>
                                            )}
                                        </div>
                                        <ul className="flex flex-wrap gap-2">
                                            {skills.map((skill) => (
                                                <li
                                                    key={skill.label}
                                                    className={`inline-flex h-[34px] items-center gap-2 rounded-lg border px-3 text-sm ${skillChip[skill.state]}`}
                                                >
                                                    {skill.state !== 'unknown' && (
                                                        <span aria-hidden="true">{skill.state === 'have' ? '●' : '○'}</span>
                                                    )}
                                                    {skill.label}
                                                    {skill.state !== 'unknown' && (
                                                        <span className="sr-only">
                                                            {skill.state === 'have' ? t('(on your profile)') : t('(not on your profile)')}
                                                        </span>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </section>

                            <section aria-labelledby="vacancy-terms-title" className={`${card} flex flex-col gap-4 p-8`}>
                                <h2 id="vacancy-terms-title" className={sectionTitle}>
                                    {t('Vacancy terms')}
                                </h2>
                                <dl className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-x-6 gap-y-4">
                                    {termRows.map((row) => (
                                        <div key={row.id} className="flex flex-col gap-1" data-term={row.id} data-known={row.value !== null}>
                                            <dt className="text-[13px] text-[#8b8b96]">{row.label}</dt>
                                            <dd className={row.value === null ? 'text-sm text-[#8b8b96]' : 'text-[15px] text-[#e4e4e9]'}>
                                                {row.value === null ? (
                                                    t('Not stated')
                                                ) : row.steps.length > 0 ? (
                                                    <ol className="list-inside list-decimal">
                                                        {row.steps.map((step, index) => (
                                                            <li key={`${index}:${step}`}>{step}</li>
                                                        ))}
                                                    </ol>
                                                ) : (
                                                    row.value
                                                )}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>

                            {fitGroups.length > 0 && (
                                <section aria-labelledby="vacancy-fit-title" className={`${card} flex flex-col gap-4 p-8`} data-section="conditions">
                                    <h2 id="vacancy-fit-title" className={sectionTitle}>
                                        {t('How you fit the terms')}
                                    </h2>
                                    <p className="text-[13px] text-[#8b8b96]">
                                        {t('Based on what is saved on your profile and stated on this vacancy.')}
                                    </p>
                                    {fitGroups.map((group) => (
                                        <div key={group.status} className="flex flex-col gap-2" data-condition-group={group.status}>
                                            <h3 className="text-[15px] font-semibold text-[#e4e4e9]">{group.title}</h3>
                                            <ul className="flex flex-col gap-2">
                                                {group.rows.map((row) => (
                                                    <li key={row.id} className="flex flex-col gap-0.5" data-condition={row.id}>
                                                        <span className="text-[13px] text-[#8b8b96]">{row.label}</span>
                                                        <span className="text-[15px] text-[#e4e4e9]">{row.text}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </section>
                            )}

                            {company.name && (
                                <section
                                    id="company"
                                    aria-labelledby="vacancy-company-title"
                                    className={`${card} flex flex-wrap items-center gap-5 px-8 py-7`}
                                >
                                    <span
                                        aria-hidden="true"
                                        className="font-display flex size-14 shrink-0 items-center justify-center rounded-[14px] text-[19px] font-semibold"
                                        style={{ backgroundColor: tone.background, color: tone.color }}
                                    >
                                        {companyInitials(company.name)}
                                    </span>
                                    <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
                                        <h2 id="vacancy-company-title" className="font-display text-lg font-semibold">
                                            {company.name}
                                        </h2>
                                        {companySize ? <span className="text-sm text-[#9a9aa6]">{companySize}</span> : null}
                                    </div>
                                </section>
                            )}
                        </article>

                        {/* ── Side column ───────────────────────────────────────── */}
                        <aside className="flex flex-[1_1_340px] flex-col gap-4" aria-label={t('Apply')}>
                            {flash?.success && (
                                <p
                                    role="status"
                                    className="bg-success/10 text-success rounded-xl border border-[color-mix(in_srgb,var(--success)_30%,transparent)] p-4 text-sm font-medium"
                                >
                                    {flash.success}
                                </p>
                            )}

                            {panel === 'candidate' && match && (
                                <section aria-labelledby="vacancy-match-title" className={`${card} flex flex-col gap-5 p-6`}>
                                    <div className="flex items-center gap-[18px]">
                                        <MatchRing
                                            score={match.score}
                                            category={match.category}
                                            aiScored={match.is_ai}
                                            size={88}
                                            ringWidth={7}
                                            valueClassName="font-mono text-2xl"
                                        />
                                        <div className="flex min-w-0 flex-col gap-1.5">
                                            <span className="font-mono text-xs font-medium tracking-[0.06em] text-[#8b8b96] uppercase">
                                                {match.is_ai ? t('AI match score') : t('Keyword match')}
                                            </span>
                                            <h2
                                                id="vacancy-match-title"
                                                className="font-display text-[22px] font-semibold"
                                                style={{ color: match.is_ai ? categoryColor(match.category) : 'var(--match-none)' }}
                                            >
                                                {matchCategoryLabel(match.category, t)}
                                            </h2>
                                            {match.reason ? <span className="text-[13px] text-[#9a9aa6]">{t(match.reason)}</span> : null}
                                        </div>
                                    </div>
                                    <FactorBars variant="board" factors={match.factors ?? {}} notes={notes} />
                                </section>
                            )}

                            {panel === 'closed' && (
                                <section aria-label={t('Apply')} className={`${card} p-6`}>
                                    <p className="text-[#9a9aa6]">{t('This position is closed and no longer accepts applications.')}</p>
                                </section>
                            )}

                            {panel === 'applied' && (
                                <section aria-label={t('Apply')} className={`${card} p-6`}>
                                    <p className="flex items-center gap-2 font-medium">
                                        <CircleCheck className="text-success size-5 shrink-0" aria-hidden />
                                        {t('You have already applied to this vacancy.')}
                                    </p>
                                </section>
                            )}

                            {panel === 'employer' && (
                                <section aria-label={t('Apply')} className={`${card} p-6`}>
                                    <p className="text-[#9a9aa6]">{t('Employer accounts cannot apply to vacancies.')}</p>
                                </section>
                            )}

                            {panel === 'candidate' && (
                                <section aria-label={t('Apply now')} className={`${card} p-6`}>
                                    <form onSubmit={submit} className="flex flex-col gap-3.5">
                                        {message}
                                        <InputError message={(errors as Record<string, string>).apply} />
                                        {/* Longer ro/ru labels wrap inside the card instead of widening the form (FR-401). */}
                                        {applyButton(t('Apply now'))}
                                        <div className="flex items-center gap-2.5 rounded-[10px] border border-[#1f1f28] bg-[#0f0f14] px-3.5 py-3 text-[13px] text-[#b4b4be]">
                                            <FileText className="size-4 shrink-0" aria-hidden />
                                            <span className="flex-1">{t('Your profile and resume go with your application.')}</span>
                                            <Link
                                                href="/profile"
                                                className="text-[#8db5ff] transition-colors duration-200 ease-in-out hover:text-white"
                                            >
                                                {t('Change')}
                                            </Link>
                                        </div>
                                    </form>
                                </section>
                            )}

                            {panel === 'guest' && (
                                <>
                                    <section aria-labelledby="vacancy-guest-title" className={`${card} flex flex-col gap-[18px] p-6`}>
                                        <div className="flex flex-col gap-1.5">
                                            <h2 id="vacancy-guest-title" className="font-display text-[22px] font-semibold">
                                                {t('Apply — no account needed')}
                                            </h2>
                                            <p className="text-sm text-[#9a9aa6]">{t('Just your email and resume.')}</p>
                                        </div>
                                        <form onSubmit={submit} className="flex flex-col gap-3.5">
                                            <div className="flex flex-col gap-1.5">
                                                <Label htmlFor="guest_name" className={labelClass}>
                                                    {t('Full name')}
                                                </Label>
                                                <Input
                                                    id="guest_name"
                                                    required
                                                    value={data.guest_name}
                                                    onChange={(e) => setData('guest_name', e.target.value)}
                                                    placeholder={t('Your name')}
                                                    className={fieldClass}
                                                />
                                                <InputError message={errors.guest_name} />
                                            </div>
                                            <div className="flex flex-col gap-1.5">
                                                <Label htmlFor="guest_email" className={labelClass}>
                                                    {t('Email')}
                                                </Label>
                                                <Input
                                                    id="guest_email"
                                                    type="email"
                                                    required
                                                    value={data.guest_email}
                                                    onChange={(e) => setData('guest_email', e.target.value)}
                                                    placeholder="you@example.com"
                                                    className={fieldClass}
                                                />
                                                <InputError message={errors.guest_email} />
                                            </div>
                                            <div className="flex flex-col gap-1.5">
                                                <Label htmlFor="resume" className={labelClass}>
                                                    {t('Resume (PDF, DOC, DOCX or TXT)')}
                                                </Label>
                                                <FileDrop
                                                    id="resume"
                                                    variant="stacked"
                                                    hint={t('Up to 5 MB')}
                                                    file={data.resume}
                                                    onChange={(file) => setData('resume', file)}
                                                    accept=".pdf,.doc,.docx,.txt"
                                                    required
                                                    invalid={!!errors.resume}
                                                />
                                                <InputError message={errors.resume} />
                                            </div>
                                            {message}
                                            <InputError message={(errors as Record<string, string>).apply} />
                                            {applyButton(t('Apply'))}
                                        </form>
                                    </section>

                                    <section className="flex items-center gap-4 rounded-[20px] border border-[rgba(62,130,255,0.22)] bg-[rgba(62,130,255,0.07)] p-5">
                                        <div
                                            aria-hidden="true"
                                            className="flex size-14 shrink-0 items-center justify-center rounded-full"
                                            style={{ background: 'conic-gradient(#3e82ff 0 70%, #262630 0)' }}
                                        >
                                            <span className="flex size-[46px] items-center justify-center rounded-full bg-[#10131c] font-mono text-base font-semibold text-[#8db5ff]">
                                                ?
                                            </span>
                                        </div>
                                        <div className="flex flex-1 flex-col gap-1">
                                            <span className="text-[15px] font-semibold">{t('How well do you match?')}</span>
                                            <span className="text-[13px] text-[#b4b4be]">
                                                {t('Create a free profile to see a score on every job.')}
                                            </span>
                                        </div>
                                        <Link
                                            href="/register"
                                            className="text-sm font-semibold text-[#8db5ff] transition-colors duration-200 ease-in-out hover:text-white"
                                        >
                                            {t('Join us')}
                                        </Link>
                                    </section>
                                </>
                            )}
                        </aside>
                    </div>

                    {similar.length > 0 && (
                        <section className="mt-6 flex flex-col gap-4" aria-labelledby="vacancy-similar-title">
                            <h2 id="vacancy-similar-title" className="font-display text-[22px] font-semibold">
                                {t('Similar jobs')}
                            </h2>
                            <ul className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
                                {similar.map((job) => (
                                    <SimilarJobCard key={job.id} job={job} />
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </main>
            <AppFooter />
        </>
    );
}

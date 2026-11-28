import ChipInput from '@/components/chip-input';
import InputError from '@/components/input-error';
import NumberInput from '@/components/number-input';
import SimpleSelect from '@/components/simple-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { addChips } from '@/lib/input-logic';
import { matchFactorDescription, matchFactorLabel, vacancyTagLabel } from '@/lib/labels';
import { strengthChecklist, strengthSummary, toggleWorkType, WORK_TYPES } from '@/lib/profile-board';
import { CURRENCIES } from '@/lib/settings-options';
import { profileStrengthPercent } from '@/lib/shell-nav';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, useForm } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { FormEventHandler, type ReactNode } from 'react';

interface ProfileData {
    headline: string | null;
    bio: string | null;
    seniority: string | null;
    years_experience: number | null;
    skills: string[];
    technologies: string[];
    languages: string[];
    github_url: string | null;
    linkedin_url: string | null;
    portfolio_url: string | null;
    salary_min: number | null;
    salary_max: number | null;
    salary_currency: string | null;
    salary_period: string | null;
    salary_basis: string | null;
    required_conditions: string[];
    open_to_offers: boolean;
    discovery_paused_until: string | null;
    excluded_company_ids: number[];
    work_types: string[];
    preferred_locations: string[];
}

interface ProfileProps {
    profile: ProfileData | null;
    /** Percent of six fields filled, from the saved profile. */
    strength: number;
    /** Common required skills in published vacancies that the saved profile does not list. */
    suggestions: string[];
    companies: { id: number; name: string }[];
    discoveryPreview: Record<string, unknown>;
}

const MATCH_FACTORS = ['skills', 'stack', 'languages', 'seniority'] as const;

/** The board's 48 px field: dark well, 10 px radius, blue focus ring. */
const fieldClass =
    'h-12 w-full rounded-[10px] border-[#262630] bg-field px-4 text-[15px] shadow-none hover:border-[#3a3a46] md:text-[15px] focus-visible:border-[#262630] focus-visible:ring-2 focus-visible:ring-accent-blue';
const textareaClass =
    'placeholder:text-muted-foreground focus-visible:ring-accent-blue aria-invalid:border-destructive bg-field w-full resize-y rounded-[10px] border border-[#262630] px-4 py-3 text-[15px] leading-[1.6] transition-[border-color] duration-200 ease-in-out outline-none hover:border-[#3a3a46] focus-visible:ring-2';
const labelClass = 'text-sm font-medium text-[#c9c9d1]';
const cardClass = 'flex flex-col rounded-[18px] border border-[#23232c] bg-[#131319]';
const checkMark = 'M5 12l5 5l9-10';

/** First message for `field` or any of its array items (`skills.0`). */
function fieldError(errors: Partial<Record<string, string>>, field: string): string | undefined {
    const key = Object.keys(errors).find((name) => name === field || name.startsWith(`${field}.`));
    return key ? errors[key] : undefined;
}

function Section({
    id,
    title,
    aside,
    gap = 'gap-[18px]',
    children,
}: {
    id: string;
    title: string;
    aside?: string;
    gap?: string;
    children: ReactNode;
}) {
    return (
        <section aria-labelledby={id} className={cn(cardClass, 'p-7', gap)}>
            {aside ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id={id} className="font-display text-lg font-semibold">
                        {title}
                    </h2>
                    <span className="text-[13px] text-[#8b8b96]">{aside}</span>
                </div>
            ) : (
                <h2 id={id} className="font-display text-lg font-semibold">
                    {title}
                </h2>
            )}
            {children}
        </section>
    );
}

function Field({ htmlFor, label, error, children }: { htmlFor: string; label: string; error?: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={htmlFor} className={labelClass}>
                {label}
            </Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

export default function CandidateProfile({ profile, strength, suggestions, companies, discoveryPreview }: ProfileProps) {
    const { t } = useT();
    const { data, setData, put, processing, errors, recentlySuccessful, transform, clearErrors } = useForm({
        headline: profile?.headline ?? '',
        bio: profile?.bio ?? '',
        seniority: profile?.seniority ?? '',
        years_experience: profile?.years_experience ?? ('' as number | ''),
        skills: profile?.skills ?? ([] as string[]),
        technologies: profile?.technologies ?? ([] as string[]),
        languages: profile?.languages ?? ([] as string[]),
        github_url: profile?.github_url ?? '',
        linkedin_url: profile?.linkedin_url ?? '',
        portfolio_url: profile?.portfolio_url ?? '',
        salary_min: profile?.salary_min ?? ('' as number | ''),
        salary_max: profile?.salary_max ?? ('' as number | ''),
        salary_currency: profile?.salary_currency ?? '',
        salary_period: profile?.salary_period ?? '',
        salary_basis: profile?.salary_basis ?? '',
        required_conditions: profile?.required_conditions ?? ([] as string[]),
        open_to_offers: profile?.open_to_offers ?? false,
        pause_discovery: Boolean(profile?.discovery_paused_until && new Date(profile.discovery_paused_until) > new Date()),
        excluded_company_ids: profile?.excluded_company_ids ?? ([] as number[]),
        work_types: profile?.work_types ?? ([] as string[]),
        preferred_locations: profile?.preferred_locations ?? ([] as string[]),
    });
    const salaryCurrencyOption = CURRENCIES.find(({ code }) => code === data.salary_currency);
    const salaryPrefix = salaryCurrencyOption?.symbol;
    const salaryPrefixClass = salaryPrefix ? (salaryPrefix.length > 1 ? 'pl-14' : 'pl-9') : '';

    const strengthPercent = profileStrengthPercent(strength) ?? 0;
    const checklist = strengthChecklist(profile, t);
    const taken = new Set(data.skills.map((skill) => skill.toLowerCase()));
    const visibleSuggestions = suggestions.filter((skill) => !taken.has(skill.toLowerCase()));
    const currentDiscoveryPreview = {
        ...discoveryPreview,
        seniority: data.seniority || null,
        years_experience: data.years_experience === '' ? null : data.years_experience,
        skills: data.skills,
        technologies: data.technologies,
        languages: data.languages,
        work_types: data.work_types,
        preferred_locations: data.preferred_locations,
        salary_min: data.salary_min === '' ? null : data.salary_min,
        salary_max: data.salary_max === '' ? null : data.salary_max,
        salary_currency: data.salary_currency || null,
        salary_period: data.salary_period || null,
        salary_basis: data.salary_basis || null,
        required_conditions: data.required_conditions,
    };

    useResetErrorsOnLocaleChange({ clearErrors });

    const breadcrumbs: BreadcrumbItem[] = [{ title: t('My profile'), href: '/profile' }];
    const errorFor = (field: string) => fieldError(errors, field);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        // Same payload as before the redesign: arrays for the chip fields, empty values as null.
        transform((formData) => ({
            headline: formData.headline || null,
            bio: formData.bio || null,
            seniority: formData.seniority || null,
            years_experience: formData.years_experience === '' ? null : Number(formData.years_experience),
            skills: formData.skills,
            technologies: formData.technologies,
            languages: formData.languages,
            github_url: formData.github_url || null,
            linkedin_url: formData.linkedin_url || null,
            portfolio_url: formData.portfolio_url || null,
            salary_min: formData.salary_min === '' ? null : Number(formData.salary_min),
            salary_max: formData.salary_max === '' ? null : Number(formData.salary_max),
            salary_currency: formData.salary_currency || null,
            salary_period: formData.salary_period || null,
            salary_basis: formData.salary_basis || null,
            required_conditions: formData.required_conditions,
            open_to_offers: formData.open_to_offers,
            pause_discovery: formData.pause_discovery,
            excluded_company_ids: formData.excluded_company_ids,
            work_types: formData.work_types,
            preferred_locations: formData.preferred_locations,
        }));

        put('/profile', { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('My profile')} />
            <div className="flex w-full max-w-[1180px] flex-1 flex-col gap-7 px-6 py-[50px] md:px-10">
                <header className="flex flex-col gap-2">
                    <span className="font-mono text-xs font-medium tracking-[0.08em] text-[#8b8b96] uppercase">{t('Candidate profile')}</span>
                    <h1 className="font-display text-4xl font-semibold tracking-[-0.025em]">{t('My profile')}</h1>
                    <p className="text-base text-[#9a9aa6]">{t('Your skills and preferences power job matching and your personalized feed.')}</p>
                </header>

                <div className="flex flex-wrap items-start gap-6">
                    <form onSubmit={submit} className="flex min-w-0 flex-[999_1_520px] flex-col gap-5" aria-busy={processing}>
                        <Section id="profile-about" title={t('About you')}>
                            <Field htmlFor="headline" label={t('Headline')} error={errorFor('headline')}>
                                <Input
                                    id="headline"
                                    className={fieldClass}
                                    value={data.headline}
                                    onChange={(e) => setData('headline', e.target.value)}
                                    placeholder={t('e.g. Frontend Developer (React/TypeScript)')}
                                    aria-invalid={errorFor('headline') ? true : undefined}
                                />
                            </Field>
                            <Field htmlFor="bio" label={t('About')} error={errorFor('bio')}>
                                <textarea
                                    id="bio"
                                    rows={4}
                                    className={textareaClass}
                                    value={data.bio}
                                    onChange={(e) => setData('bio', e.target.value)}
                                    aria-invalid={errorFor('bio') ? true : undefined}
                                />
                            </Field>
                        </Section>

                        <Section id="profile-experience" title={t('Experience & preferences')}>
                            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-4">
                                <Field htmlFor="seniority" label={t('Seniority')} error={errorFor('seniority')}>
                                    <SimpleSelect
                                        id="seniority"
                                        className={cn(fieldClass, 'hover:bg-field px-4')}
                                        value={data.seniority}
                                        onChange={(v) => setData('seniority', v)}
                                        placeholder="—"
                                        options={[
                                            { value: '', label: '—' },
                                            { value: 'junior', label: vacancyTagLabel('junior', t) },
                                            { value: 'mid', label: vacancyTagLabel('mid', t) },
                                            { value: 'senior', label: vacancyTagLabel('senior', t) },
                                            { value: 'lead', label: vacancyTagLabel('lead', t) },
                                        ]}
                                    />
                                </Field>
                                <Field htmlFor="years" label={t('Years of experience')} error={errorFor('years_experience')}>
                                    <NumberInput
                                        id="years"
                                        min={0}
                                        max={60}
                                        value={data.years_experience}
                                        onChange={(v) => setData('years_experience', v)}
                                        inputClassName={fieldClass}
                                    />
                                </Field>
                            </div>

                            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))] gap-4">
                                <Field htmlFor="salary_currency" label={t('Salary currency')} error={errorFor('salary_currency')}>
                                    <SimpleSelect
                                        id="salary_currency"
                                        className={cn(fieldClass, 'hover:bg-field px-4')}
                                        value={data.salary_currency}
                                        onChange={(value) => setData('salary_currency', value)}
                                        placeholder={t('Unknown')}
                                        options={[
                                            { value: '', label: t('Unknown') },
                                            ...CURRENCIES.map(({ code, label }) => ({ value: code, label: `${label} (${code})` })),
                                        ]}
                                    />
                                </Field>
                                <Field htmlFor="salary_period" label={t('Salary period')} error={errorFor('salary_period')}>
                                    <SimpleSelect
                                        id="salary_period"
                                        className={cn(fieldClass, 'hover:bg-field px-4')}
                                        value={data.salary_period}
                                        onChange={(value) => setData('salary_period', value)}
                                        placeholder={t('Unknown')}
                                        options={[
                                            { value: '', label: t('Unknown') },
                                            ...['hour', 'day', 'month', 'year'].map((value) => ({ value, label: t(value) })),
                                        ]}
                                    />
                                </Field>
                                <Field htmlFor="salary_basis" label={t('Salary basis')} error={errorFor('salary_basis')}>
                                    <SimpleSelect
                                        id="salary_basis"
                                        className={cn(fieldClass, 'hover:bg-field px-4')}
                                        value={data.salary_basis}
                                        onChange={(value) => setData('salary_basis', value)}
                                        placeholder={t('Unknown')}
                                        options={[
                                            { value: '', label: t('Unknown') },
                                            { value: 'gross', label: t('Gross') },
                                            { value: 'net', label: t('Net') },
                                        ]}
                                    />
                                </Field>
                            </div>

                            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                                <legend className={cn(labelClass, 'mb-2')}>{t('Must have')}</legend>
                                {[
                                    ['salary', t('Salary range')],
                                    ['work_types', t('Work type')],
                                    ['locations', t('Location')],
                                ].map(([value, label]) => (
                                    <label key={value} className="flex min-h-10 items-center gap-3 text-sm text-[#c9c9d1]">
                                        <input
                                            type="checkbox"
                                            checked={data.required_conditions.includes(value)}
                                            onChange={(event) =>
                                                setData(
                                                    'required_conditions',
                                                    event.target.checked
                                                        ? [...data.required_conditions, value]
                                                        : data.required_conditions.filter((condition) => condition !== value),
                                                )
                                            }
                                        />
                                        {label}
                                    </label>
                                ))}
                                <InputError message={errorFor('required_conditions')} />
                            </fieldset>

                            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                                <legend className={cn(labelClass, 'mb-2')}>{t('Work type')}</legend>
                                <div className="flex flex-wrap gap-2">
                                    {WORK_TYPES.map((value) => {
                                        const pressed = data.work_types.includes(value);

                                        return (
                                            <button
                                                key={value}
                                                type="button"
                                                aria-pressed={pressed}
                                                onClick={() => setData('work_types', toggleWorkType(data.work_types, value))}
                                                className={cn(
                                                    'focus-visible:ring-accent-blue flex h-10 cursor-pointer items-center rounded-[9px] border px-[14px] text-sm font-medium transition-[background-color,border-color] duration-200 ease-in-out outline-none focus-visible:ring-2',
                                                    pressed
                                                        ? 'gap-2 border-[#FB3D46] bg-[rgba(251,61,70,0.08)] text-[#F4F4F6]'
                                                        : 'border-[#2C2C36] bg-transparent text-[#B4B4BE] hover:border-[#45454F] hover:bg-[#1C1C25]',
                                                )}
                                            >
                                                {pressed && (
                                                    <svg
                                                        width="14"
                                                        height="14"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="#FB3D46"
                                                        strokeWidth="3"
                                                        strokeLinecap="round"
                                                        aria-hidden="true"
                                                    >
                                                        <path d={checkMark} />
                                                    </svg>
                                                )}
                                                {vacancyTagLabel(value, t)}
                                            </button>
                                        );
                                    })}
                                </div>
                                <InputError message={errorFor('work_types')} />
                            </fieldset>

                            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-4">
                                <Field htmlFor="salary_min" label={t('Salary from')} error={errorFor('salary_min')}>
                                    <NumberInput
                                        id="salary_min"
                                        min={0}
                                        step={100}
                                        prefix={salaryPrefix}
                                        value={data.salary_min}
                                        onChange={(v) => setData('salary_min', v)}
                                        inputClassName={cn(fieldClass, salaryPrefixClass)}
                                    />
                                </Field>
                                <Field htmlFor="salary_max" label={t('Salary to')} error={errorFor('salary_max')}>
                                    <NumberInput
                                        id="salary_max"
                                        min={0}
                                        step={100}
                                        prefix={salaryPrefix}
                                        value={data.salary_max}
                                        onChange={(v) => setData('salary_max', v)}
                                        inputClassName={cn(fieldClass, salaryPrefixClass)}
                                    />
                                </Field>
                            </div>

                            <Field htmlFor="preferred_locations" label={t('Location')} error={errorFor('preferred_locations')}>
                                <ChipInput
                                    variant="board"
                                    id="preferred_locations"
                                    value={data.preferred_locations}
                                    onChange={(v) => setData('preferred_locations', v)}
                                    placeholder="Chișinău, Remote"
                                />
                            </Field>
                        </Section>

                        <Section id="profile-privacy" title={t('Discovery privacy')}>
                            <label className="flex min-h-12 items-center gap-3 text-sm text-[#c9c9d1]">
                                <input
                                    type="checkbox"
                                    checked={data.open_to_offers}
                                    onChange={(event) => setData('open_to_offers', event.target.checked)}
                                    aria-describedby="open-to-offers-description"
                                />
                                <span>{t('Open to offers')}</span>
                            </label>
                            <p id="open-to-offers-description" className="text-sm text-[#9a9aa6]">
                                {t('Off by default. This shares only the structured preferences and skills shown in the preview.')}
                            </p>
                            <label className="flex min-h-12 items-center gap-3 text-sm text-[#c9c9d1]">
                                <input
                                    type="checkbox"
                                    checked={data.pause_discovery}
                                    onChange={(event) => setData('pause_discovery', event.target.checked)}
                                    aria-describedby="pause-discovery-description"
                                />
                                <span>{t('Pause discovery for two weeks')}</span>
                            </label>
                            <p id="pause-discovery-description" className="text-sm text-[#9a9aa6]">
                                {t('Discovery resumes after two weeks only if Open to offers remains on.')}
                            </p>
                            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                                <legend className={cn(labelClass, 'mb-2')}>{t('Exclude companies')}</legend>
                                {companies.length === 0 ? (
                                    <p className="text-sm text-[#9a9aa6]">{t('No verified companies are available to exclude.')}</p>
                                ) : (
                                    companies.map((company) => (
                                        <label key={company.id} className="flex min-h-10 items-center gap-3 text-sm text-[#c9c9d1]">
                                            <input
                                                type="checkbox"
                                                checked={data.excluded_company_ids.includes(company.id)}
                                                onChange={(event) =>
                                                    setData(
                                                        'excluded_company_ids',
                                                        event.target.checked
                                                            ? [...data.excluded_company_ids, company.id]
                                                            : data.excluded_company_ids.filter((id) => id !== company.id),
                                                    )
                                                }
                                            />
                                            {company.name}
                                        </label>
                                    ))
                                )}
                            </fieldset>
                            <div aria-labelledby="discovery-preview-heading" className="rounded-xl border border-[#2c2c36] bg-[#101015] p-4">
                                <h3 id="discovery-preview-heading" className="mb-3 font-medium">
                                    {t('Anonymous discovery preview')}
                                </h3>
                                <p className="mb-3 text-sm text-[#9a9aa6]">
                                    {t('Name, photo, contact details, CV, free-text profile fields and links are hidden.')}
                                </p>
                                <dl className="grid gap-2 text-sm">
                                    {Object.entries(currentDiscoveryPreview).map(([key, value]) => (
                                        <div key={key} className="grid gap-1 sm:grid-cols-[180px_1fr]">
                                            <dt className="text-[#9a9aa6]">{t(key.replaceAll('_', ' '))}</dt>
                                            <dd className="m-0 break-words text-[#c9c9d1]">
                                                {Array.isArray(value)
                                                    ? value.join(', ') || t('Unknown')
                                                    : value == null || value === ''
                                                      ? t('Unknown')
                                                      : String(value)}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        </Section>

                        <Section id="profile-skills" title={t('Skills, stack & languages')} aside={t('These weigh most in your match')} gap="gap-5">
                            <Field htmlFor="skills" label={t('Skills')} error={errorFor('skills')}>
                                <ChipInput
                                    variant="board"
                                    id="skills"
                                    value={data.skills}
                                    onChange={(v) => setData('skills', v)}
                                    placeholder={t('Add a skill')}
                                />
                            </Field>
                            <Field htmlFor="technologies" label={t('Technologies')} error={errorFor('technologies')}>
                                <ChipInput
                                    variant="board"
                                    id="technologies"
                                    value={data.technologies}
                                    onChange={(v) => setData('technologies', v)}
                                    placeholder={t('Add a technology')}
                                />
                            </Field>
                            <Field htmlFor="languages" label={t('Languages')} error={errorFor('languages')}>
                                <ChipInput
                                    variant="board"
                                    id="languages"
                                    value={data.languages}
                                    onChange={(v) => setData('languages', v)}
                                    placeholder={t('Add a language')}
                                />
                            </Field>
                            {visibleSuggestions.length > 0 && (
                                <div
                                    role="group"
                                    aria-labelledby="skill-suggestions-label"
                                    className="flex flex-wrap items-center gap-2 rounded-xl border border-[rgba(62,130,255,0.22)] bg-[rgba(62,130,255,0.07)] px-4 py-3.5"
                                >
                                    <svg width="14" height="17" viewBox="0 0 37 45" fill="#3E82FF" aria-hidden="true">
                                        <path d="M15.87 4.18H20.54V17.17L18.21 19.48L15.87 17.17Z M20.54 40.36H15.87V27.37L18.21 25.05L20.54 27.37Z M0 24.59V19.95H13.07L15.41 22.27L13.07 24.59Z M36.88 19.95V24.59H23.81L21.47 22.27L23.81 19.95Z" />
                                    </svg>
                                    <span id="skill-suggestions-label" className="mr-1.5 text-sm text-[#c9c9d1]">
                                        {t('Often required in jobs you match:')}
                                    </span>
                                    {visibleSuggestions.map((skill) => (
                                        <button
                                            key={skill}
                                            type="button"
                                            onClick={() => setData('skills', addChips(data.skills, skill))}
                                            className="focus-visible:ring-accent-blue inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-[7px] bg-[rgba(62,130,255,0.14)] px-2.5 text-[13px] font-medium text-[#b9d1ff] transition-colors duration-200 ease-in-out outline-none hover:bg-[rgba(62,130,255,0.22)] focus-visible:ring-2"
                                        >
                                            <span aria-hidden>+</span>
                                            <span className="sr-only">{t('Add')} </span>
                                            {skill}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </Section>

                        <Section id="profile-portfolio" title={t('Portfolio')}>
                            <Field htmlFor="portfolio" label={t('Portfolio')} error={errorFor('portfolio_url')}>
                                <Input
                                    id="portfolio"
                                    inputMode="url"
                                    className={cn(fieldClass, 'border-dashed border-[#34343f]')}
                                    value={data.portfolio_url}
                                    onChange={(e) => setData('portfolio_url', e.target.value)}
                                    placeholder="https://"
                                    aria-invalid={errorFor('portfolio_url') ? true : undefined}
                                />
                            </Field>
                            <Field htmlFor="github" label="GitHub" error={errorFor('github_url')}>
                                <Input
                                    id="github"
                                    className={fieldClass}
                                    value={data.github_url}
                                    onChange={(e) => setData('github_url', e.target.value)}
                                    placeholder="https://github.com/…"
                                    aria-invalid={errorFor('github_url') ? true : undefined}
                                />
                            </Field>
                            <Field htmlFor="linkedin" label="LinkedIn" error={errorFor('linkedin_url')}>
                                <Input
                                    id="linkedin"
                                    className={fieldClass}
                                    value={data.linkedin_url}
                                    onChange={(e) => setData('linkedin_url', e.target.value)}
                                    placeholder="https://linkedin.com/in/…"
                                    aria-invalid={errorFor('linkedin_url') ? true : undefined}
                                />
                            </Field>
                        </Section>

                        <div className="flex flex-wrap items-center gap-4">
                            <Button type="submit" variant="cta" size="xl" disabled={processing}>
                                {t('Save profile')}
                            </Button>
                            <span className="text-sm text-[#8b8b96]">{t('Your feed re-ranks right after saving.')}</span>
                            <div role="status" aria-live="polite">
                                <Transition
                                    show={recentlySuccessful}
                                    enter="transition ease-in-out"
                                    enterFrom="opacity-0"
                                    leave="transition ease-in-out"
                                    leaveTo="opacity-0"
                                >
                                    <p className="inline-flex items-center gap-2 text-[13px] text-[#2dd4a4]">
                                        <svg
                                            width="14"
                                            height="14"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            aria-hidden="true"
                                        >
                                            <path d={checkMark} />
                                        </svg>
                                        {t('Saved')}
                                    </p>
                                </Transition>
                            </div>
                        </div>
                    </form>

                    <aside className="flex flex-[1_1_280px] flex-col gap-4">
                        <section aria-labelledby="profile-strength-heading" className={cn(cardClass, 'gap-[18px] p-6')}>
                            <div className="flex items-center gap-4">
                                <div
                                    role="img"
                                    aria-label={`${t('Profile strength')} ${strengthPercent}%`}
                                    className="flex size-[72px] shrink-0 items-center justify-center rounded-full"
                                    style={{ background: `conic-gradient(#3e82ff 0 ${strengthPercent}%, #262630 0)` }}
                                >
                                    <span className="num flex size-[60px] items-center justify-center rounded-full bg-[#131319] font-mono text-lg font-semibold">
                                        {strengthPercent}
                                    </span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <h2 id="profile-strength-heading" className="font-display text-[17px] font-semibold">
                                        {t('Profile strength')}
                                    </h2>
                                    <span className="text-[13px] text-[#9a9aa6]">{strengthSummary(strengthPercent, t)}</span>
                                </div>
                            </div>
                            <ul className="flex flex-col gap-2.5 text-sm">
                                {checklist.map((row) => (
                                    <li key={row.id} className={cn('flex items-center gap-2.5', row.done ? 'text-[#c9c9d1]' : 'text-foreground')}>
                                        {row.done ? (
                                            <Check aria-hidden className="size-4 stroke-[3] text-[#2dd4a4]" />
                                        ) : (
                                            <span aria-hidden className="size-4 rounded-full border-2 border-[#45454f]" />
                                        )}
                                        {row.label}
                                    </li>
                                ))}
                            </ul>
                        </section>

                        <section
                            aria-labelledby="match-scored-heading"
                            className="bg-field flex flex-col gap-3.5 rounded-[18px] border border-[#1f1f28] p-6"
                        >
                            <h2 id="match-scored-heading" className="font-display text-base font-semibold">
                                {t('How your match is scored')}
                            </h2>
                            <dl className="flex flex-col gap-3 text-sm leading-normal">
                                {MATCH_FACTORS.map((factor) => (
                                    <div key={factor}>
                                        <dt className="font-semibold text-[#e4e4e9]">{matchFactorLabel(factor, t)}</dt>
                                        <dd className="text-[#9a9aa6]">{matchFactorDescription(factor, t)}</dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    </aside>
                </div>
            </div>
        </AppLayout>
    );
}

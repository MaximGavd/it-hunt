import AppLogoMark from '@/components/app-logo-mark';
import ChipInput from '@/components/chip-input';
import InputError from '@/components/input-error';
import NumberInput from '@/components/number-input';
import SegmentedControl from '@/components/segmented-control';
import SimpleSelect from '@/components/simple-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VacancySalary } from '@/components/vacancy-salary';
import AppLayout from '@/layouts/app-layout';
import { useResetErrorsOnLocaleChange, useT, type TranslateFn } from '@/lib/i18n';
import { formatTag, vacancyTagLabel } from '@/lib/labels';
import { companyInitials } from '@/lib/search-filters';
import { CURRENCIES, currencyDisplay } from '@/lib/settings-options';
import { cn } from '@/lib/utils';
import { salaryBasisLabel, salaryPeriodLabel } from '@/lib/vacancy-detail';
import { buildVacancyPayload, type VacancyFormValues } from '@/lib/vacancy-form';
import { matchingCheckCopy, matchingChecks, previewSalary, previewTags } from '@/lib/vacancy-preview';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler, type ReactNode } from 'react';

interface VacancyData {
    id: number;
    title: string;
    description: string;
    required_skills: string[];
    technologies: string[];
    seniority: string | null;
    languages: string[];
    salary_min: number | null;
    salary_max: number | null;
    currency: string | null;
    salary_period: string | null;
    salary_basis: string | null;
    work_type: string | null;
    office_days: number | null;
    work_from_moldova: boolean | null;
    team_languages: string[];
    interview_languages: string[];
    hiring_stages: string[];
    employment_type: string | null;
    location: string | null;
    status: string;
}

interface Props {
    company: { name: string; verification_status: string } | null;
    vacancy: VacancyData | null;
}

const WORK_TYPES = ['remote', 'hybrid', 'office'] as const;
const EMPLOYMENT_TYPES = ['full', 'part', 'contract', 'intern'] as const;
const SALARY_PERIODS = ['hour', 'day', 'month', 'year'] as const;
const SALARY_BASES = ['gross', 'net'] as const;

/** The board's 48 px field: dark well, 10 px radius, blue focus ring. */
const fieldClass =
    'h-12 w-full rounded-[10px] border-[#262630] bg-field px-4 text-[15px] shadow-none hover:border-[#3a3a46] md:text-[15px] focus-visible:border-[#262630] focus-visible:ring-2 focus-visible:ring-accent-blue';
const labelClass = 'text-sm font-medium text-[#c9c9d1]';
const cardClass = 'flex flex-col rounded-[18px] border border-[#23232c] bg-[#131319]';
/** Segmented well of the board: equal columns, 38 px segments. */
const segmentWellClass = 'grid w-full rounded-[11px] border-[#22222b] bg-field [&_button]:h-[38px] [&_button]:rounded-lg [&_button]:text-sm';

/** First message for `field` or any of its array items (`required_skills.0`). */
function fieldError(errors: Partial<Record<string, string>>, field: string): string | undefined {
    const key = Object.keys(errors).find((name) => name === field || name.startsWith(`${field}.`));
    return key ? errors[key] : undefined;
}

function Section({ id, title, gap = 'gap-[18px]', children }: { id: string; title: ReactNode; gap?: string; children: ReactNode }) {
    return (
        <section aria-labelledby={id} className={cn(cardClass, 'p-7', gap)}>
            <h2 id={id} className="font-display text-lg font-semibold">
                {title}
            </h2>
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

/** The vacancy as candidates see it, drawn from the form values as they are typed. */
function PreviewCard({ form, company, t }: { form: VacancyFormValues; company: Props['company']; t: TranslateFn }) {
    const tags = previewTags(form, t);
    const salary = previewSalary(form);
    const skills = form.required_skills.filter((skill) => skill.trim() !== '');
    const languages = form.languages.filter((language) => language.trim() !== '');
    const companyName = company?.name ?? null;

    return (
        <section aria-labelledby="vacancy-preview-title" className="flex flex-col gap-2.5">
            <h2 id="vacancy-preview-title" className="font-mono text-xs font-medium tracking-[0.08em] text-[#8b8b96] uppercase">
                {t('How candidates see it')}
            </h2>
            <div className="flex flex-col gap-3.5 rounded-2xl border border-[#2c2c36] bg-[#131319] p-5">
                <div className="flex items-center gap-3">
                    <span
                        aria-hidden
                        className="font-display flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#1f2a44] text-sm font-semibold text-[#8db5ff]"
                    >
                        {companyInitials(companyName)}
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-[13px] font-medium break-words">
                            {[companyName, form.location.trim() !== '' ? form.location : null].filter(Boolean).join(' · ')}
                        </span>
                        {company?.verification_status === 'verified' ? <span className="text-success text-xs">{t('Verified company')}</span> : null}
                    </span>
                </div>
                <span className="font-display text-lg font-semibold break-words">{form.title.trim() !== '' ? form.title : t('Title')}</span>
                {tags.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5" aria-label={t('Tags')}>
                        {tags.map((tag) => (
                            <li key={tag} className="inline-flex h-6 items-center rounded-md bg-[#1c1c25] px-[9px] text-xs text-[#c9c9d1]">
                                {tag}
                            </li>
                        ))}
                    </ul>
                )}
                {salary && <VacancySalary original={salary} variant="card" />}
                {skills.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5" aria-label={t('Required skills')}>
                        {skills.map((skill) => (
                            <li key={skill} className="inline-flex h-6 items-center rounded-md bg-[#1c1c25] px-[9px] text-xs text-[#c9c9d1]">
                                {skill}
                            </li>
                        ))}
                    </ul>
                )}
                {languages.length > 0 && (
                    <p className="text-[13px] text-[#8b8b96]">{t('Languages: :languages', { languages: languages.join(', ') })}</p>
                )}
            </div>
        </section>
    );
}

/** Advice only: three client-side rules from the form values. They never block saving. */
function MatchingCheckCard({ form, t }: { form: VacancyFormValues; t: TranslateFn }) {
    return (
        <section
            aria-labelledby="matching-check-title"
            className="flex flex-col gap-3.5 rounded-[18px] border border-[rgba(62,130,255,0.22)] bg-[rgba(62,130,255,0.06)] p-[22px]"
        >
            <h2 id="matching-check-title" className="font-display flex items-center gap-2.5 text-base font-semibold">
                <AppLogoMark aria-hidden className="[&_path]:fill-accent-blue h-[17px] w-3.5" />
                {t('Matching check')}
            </h2>
            <ul className="flex flex-col gap-3 text-sm leading-normal">
                {matchingChecks(form).map((check) => {
                    const copy = matchingCheckCopy(check.id, check.passed, t);

                    return (
                        <li key={check.id} className="flex gap-2.5" data-passed={check.passed}>
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke={check.passed ? '#2dd4a4' : '#f5b544'}
                                strokeWidth={check.passed ? 3 : 2.5}
                                strokeLinecap="round"
                                aria-hidden="true"
                                className="mt-[3px] shrink-0"
                            >
                                <path d={check.passed ? 'M5 12l5 5l9-10' : 'M12 2a10 10 0 1 1 0 20a10 10 0 0 1 0-20z M12 8v4 M12 16h.01'} />
                            </svg>
                            <span className="text-[#c9c9d1]">
                                <strong className="font-semibold text-[#f4f4f6]">{copy.lead}</strong> {copy.rest}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

export default function VacancyForm({ company, vacancy }: Props) {
    const editing = vacancy !== null;
    const { t } = useT();

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('Vacancies'), href: '/employer/vacancies' },
        { title: editing ? t('Edit vacancy') : t('New vacancy'), href: '#' },
    ];

    const { data, setData, post, put, processing, errors, transform, clearErrors } = useForm({
        title: vacancy?.title ?? '',
        description: vacancy?.description ?? '',
        required_skills: vacancy?.required_skills ?? ([] as string[]),
        technologies: vacancy?.technologies ?? ([] as string[]),
        seniority: vacancy?.seniority ?? '',
        languages: vacancy?.languages ?? ([] as string[]),
        salary_min: vacancy?.salary_min ?? ('' as number | ''),
        salary_max: vacancy?.salary_max ?? ('' as number | ''),
        currency: vacancy?.currency ?? 'EUR',
        // Pilot terms (spec 028): empty means "not stated", and is saved as unknown, never as a default.
        salary_period: vacancy?.salary_period ?? '',
        salary_basis: vacancy?.salary_basis ?? '',
        work_type: vacancy?.work_type ?? '',
        office_days: vacancy?.office_days ?? ('' as number | ''),
        work_from_moldova: vacancy?.work_from_moldova == null ? '' : vacancy.work_from_moldova ? 'yes' : 'no',
        team_languages: vacancy?.team_languages ?? ([] as string[]),
        interview_languages: vacancy?.interview_languages ?? ([] as string[]),
        hiring_stages: vacancy?.hiring_stages ?? ([] as string[]),
        employment_type: vacancy?.employment_type ?? '',
        location: vacancy?.location ?? '',
    });

    useResetErrorsOnLocaleChange({ clearErrors });

    const errorFor = (field: string) => fieldError(errors, field);

    const employmentLabels: Record<(typeof EMPLOYMENT_TYPES)[number], string> = {
        full: t('Full-time'),
        part: t('Part-time'),
        contract: t('Contract'),
        intern: t('Internship'),
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        // Same create and update contract as before the redesign: arrays for the chip fields, empty values as null.
        transform((f) => buildVacancyPayload(f));

        if (editing) {
            put(`/employer/vacancies/${vacancy.id}`, { preserveScroll: true });
        } else {
            post('/employer/vacancies');
        }
    };

    const chipGroups = [
        { id: 'skills', field: 'required_skills' as const, label: t('Required skills'), placeholder: t('Add a skill') },
        { id: 'tech', field: 'technologies' as const, label: t('Technologies'), placeholder: t('Add a technology') },
        { id: 'languages', field: 'languages' as const, label: t('Languages'), placeholder: t('Add a language') },
    ];

    const termGroups = [
        { id: 'team-languages', field: 'team_languages' as const, label: t('Team languages'), placeholder: t('Add a language') },
        { id: 'interview-languages', field: 'interview_languages' as const, label: t('Interview languages'), placeholder: t('Add a language') },
        { id: 'hiring-stages', field: 'hiring_stages' as const, label: t('Hiring stages'), placeholder: t('Add a stage, in order') },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={editing ? t('Edit vacancy') : t('New vacancy')} />
            <div className="flex w-full max-w-[1180px] flex-1 flex-col gap-7 px-6 py-[50px] md:px-10">
                <header className="flex flex-col gap-2">
                    <h1 className="font-display text-4xl font-semibold tracking-[-0.025em]">{editing ? t('Edit vacancy') : t('Post a vacancy')}</h1>
                    {company ? <p className="text-base text-[#9a9aa6]">{company.name}</p> : null}
                </header>

                <div className="flex flex-wrap items-start gap-6">
                    <form onSubmit={submit} className="flex min-w-0 flex-[999_1_520px] flex-col gap-5" aria-busy={processing}>
                        <Section id="vacancy-role" title={t('The role')}>
                            <Field htmlFor="title" label={t('Title')} error={errorFor('title')}>
                                <Input
                                    id="title"
                                    required
                                    className={fieldClass}
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    placeholder={t('e.g. Senior Frontend Engineer')}
                                    aria-invalid={errorFor('title') ? true : undefined}
                                />
                            </Field>

                            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-4">
                                <Field htmlFor="location" label={t('Location')} error={errorFor('location')}>
                                    <Input
                                        id="location"
                                        className={fieldClass}
                                        value={data.location}
                                        onChange={(e) => setData('location', e.target.value)}
                                        placeholder={t('Chișinău')}
                                    />
                                </Field>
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
                            </div>

                            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))] gap-4">
                                <div className="flex flex-col gap-2">
                                    <span id="work-type-label" className={labelClass}>
                                        {t('Work type')}
                                    </span>
                                    <SegmentedControl
                                        variant="quiet"
                                        className={cn(segmentWellClass, 'grid-cols-3')}
                                        aria-labelledby="work-type-label"
                                        value={data.work_type}
                                        onChange={(v) => setData('work_type', v)}
                                        options={WORK_TYPES.map((value) => ({ value, label: vacancyTagLabel(value, t) }))}
                                    />
                                    <InputError message={errorFor('work_type')} />
                                </div>

                                <div className="flex flex-col gap-2">
                                    <span id="employment-type-label" className={labelClass}>
                                        {t('Employment')}
                                    </span>
                                    <SegmentedControl
                                        variant="quiet"
                                        className={cn(segmentWellClass, 'grid-cols-4 [&_button]:text-[13px]')}
                                        aria-labelledby="employment-type-label"
                                        value={data.employment_type}
                                        onChange={(v) => setData('employment_type', v)}
                                        options={EMPLOYMENT_TYPES.map((value) => ({ value, label: employmentLabels[value] }))}
                                    />
                                    <InputError message={errorFor('employment_type')} />
                                </div>
                            </div>
                        </Section>

                        <Section id="vacancy-salary" title={t('Salary')}>
                            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))] gap-4">
                                <Field htmlFor="salary_min" label={t('Salary from')} error={errorFor('salary_min')}>
                                    <NumberInput
                                        id="salary_min"
                                        min={0}
                                        step={100}
                                        value={data.salary_min}
                                        onChange={(v) => setData('salary_min', v)}
                                        inputClassName={fieldClass}
                                    />
                                </Field>
                                <Field htmlFor="salary_max" label={t('Salary to')} error={errorFor('salary_max')}>
                                    <NumberInput
                                        id="salary_max"
                                        min={0}
                                        step={100}
                                        value={data.salary_max}
                                        onChange={(v) => setData('salary_max', v)}
                                        inputClassName={fieldClass}
                                    />
                                </Field>
                                <Field htmlFor="currency" label={t('Currency')} error={errorFor('currency')}>
                                    <SimpleSelect
                                        id="currency"
                                        className={cn(fieldClass, 'hover:bg-field px-4')}
                                        value={data.currency}
                                        onChange={(v) => setData('currency', v)}
                                        options={CURRENCIES.map((option) => ({ value: option.code, label: currencyDisplay(option.code) }))}
                                    />
                                </Field>
                                <Field htmlFor="salary_period" label={t('Salary period')} error={errorFor('salary_period')}>
                                    <SimpleSelect
                                        id="salary_period"
                                        className={cn(fieldClass, 'hover:bg-field px-4')}
                                        value={data.salary_period}
                                        onChange={(v) => setData('salary_period', v)}
                                        placeholder={t('Not stated')}
                                        options={[
                                            { value: '', label: t('Not stated') },
                                            ...SALARY_PERIODS.map((value) => ({ value, label: formatTag(salaryPeriodLabel(value, t)) })),
                                        ]}
                                    />
                                </Field>
                                <Field htmlFor="salary_basis" label={t('Gross or net')} error={errorFor('salary_basis')}>
                                    <SimpleSelect
                                        id="salary_basis"
                                        className={cn(fieldClass, 'hover:bg-field px-4')}
                                        value={data.salary_basis}
                                        onChange={(v) => setData('salary_basis', v)}
                                        placeholder={t('Not stated')}
                                        options={[
                                            { value: '', label: t('Not stated') },
                                            ...SALARY_BASES.map((value) => ({ value, label: formatTag(salaryBasisLabel(value, t)) })),
                                        ]}
                                    />
                                </Field>
                            </div>
                        </Section>

                        <Section id="vacancy-terms" title={t('Work and hiring')}>
                            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-4">
                                <Field htmlFor="office_days" label={t('Office days')} error={errorFor('office_days')}>
                                    <NumberInput
                                        id="office_days"
                                        min={0}
                                        max={7}
                                        value={data.office_days}
                                        onChange={(v) => setData('office_days', v)}
                                        placeholder={t('Not stated')}
                                        inputClassName={fieldClass}
                                    />
                                </Field>
                                <Field htmlFor="work_from_moldova" label={t('Work from Moldova')} error={errorFor('work_from_moldova')}>
                                    <SimpleSelect
                                        id="work_from_moldova"
                                        className={cn(fieldClass, 'hover:bg-field px-4')}
                                        value={data.work_from_moldova}
                                        onChange={(v) => setData('work_from_moldova', v)}
                                        placeholder={t('Not stated')}
                                        options={[
                                            { value: '', label: t('Not stated') },
                                            { value: 'yes', label: t('Permitted') },
                                            { value: 'no', label: t('Not permitted') },
                                        ]}
                                    />
                                </Field>
                            </div>
                            {termGroups.map((group) => (
                                <Field key={group.id} htmlFor={group.id} label={group.label} error={errorFor(group.field)}>
                                    <ChipInput
                                        id={group.id}
                                        variant="board"
                                        value={data[group.field]}
                                        onChange={(v) => setData(group.field, v)}
                                        placeholder={group.placeholder}
                                    />
                                </Field>
                            ))}
                        </Section>

                        <Section id="vacancy-needs" title={t('What you need')}>
                            {chipGroups.map((group) => (
                                <Field key={group.id} htmlFor={group.id} label={group.label} error={errorFor(group.field)}>
                                    <ChipInput
                                        id={group.id}
                                        variant="board"
                                        value={data[group.field]}
                                        onChange={(v) => setData(group.field, v)}
                                        placeholder={group.placeholder}
                                    />
                                </Field>
                            ))}
                        </Section>

                        <Section
                            id="vacancy-description"
                            gap="gap-3.5"
                            title={
                                <label htmlFor="description" className="cursor-text">
                                    {t('Description')}
                                </label>
                            }
                        >
                            <textarea
                                id="description"
                                required
                                rows={7}
                                className="placeholder:text-muted-foreground focus-visible:ring-accent-blue aria-invalid:border-destructive bg-field block w-full resize-y rounded-[10px] border border-[#262630] px-4 py-3.5 text-[15px] leading-[1.65] transition-[border-color] duration-200 ease-in-out outline-none hover:border-[#3a3a46] focus-visible:ring-2"
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                aria-invalid={errorFor('description') ? true : undefined}
                            />
                            <InputError message={errorFor('description')} />
                        </Section>

                        <div className="flex flex-wrap items-center gap-3.5">
                            <Button type="submit" variant="cta" size="xl" disabled={processing || !company}>
                                {editing ? t('Save changes') : t('Create draft')}
                            </Button>
                            <Link
                                href="/employer/vacancies"
                                className="focus-visible:ring-accent-blue inline-flex h-14 items-center rounded-xl border border-transparent px-[22px] text-base font-medium text-[#c9c9d1] transition-[background-color,border-color] duration-200 ease-in-out outline-none hover:border-[#45454f] hover:bg-[#1c1c25] focus-visible:ring-2"
                            >
                                {t('Cancel')}
                            </Link>
                            {!company ? (
                                <span className="text-sm text-[#8b8b96]">{t('Create your company first')}</span>
                            ) : !editing ? (
                                <span className="text-sm text-[#8b8b96]">{t('Created as a draft — publish from the vacancies list.')}</span>
                            ) : null}
                        </div>
                    </form>

                    <aside className="flex flex-[1_1_320px] flex-col gap-4" aria-label={t('Preview')}>
                        <PreviewCard form={data} company={company} t={t} />
                        <MatchingCheckCard form={data} t={t} />
                    </aside>
                </div>
            </div>
        </AppLayout>
    );
}

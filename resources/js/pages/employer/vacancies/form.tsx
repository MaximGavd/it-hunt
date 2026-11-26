import ChipInput from '@/components/chip-input';
import InputError from '@/components/input-error';
import NumberInput from '@/components/number-input';
import SegmentedControl from '@/components/segmented-control';
import SimpleSelect from '@/components/simple-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VacancySalary } from '@/components/vacancy-salary';
import AppLayout from '@/layouts/app-layout';
import { useResetErrorsOnLocaleChange, useT, type TranslateFn } from '@/lib/i18n';
import { vacancyTagLabel } from '@/lib/labels';
import { companyInitials } from '@/lib/search-filters';
import { buildVacancyPayload, type VacancyFormValues } from '@/lib/vacancy-form';
import { previewSalary, previewTags } from '@/lib/vacancy-preview';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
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
    work_type: string | null;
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

const textareaClass =
    'border-input bg-field placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] duration-200 ease-in-out outline-none focus-visible:ring-[3px] aria-invalid:border-destructive';

/** First message for `field` or any of its array items (`required_skills.0`). */
function fieldError(errors: Partial<Record<string, string>>, field: string): string | undefined {
    const key = Object.keys(errors).find((name) => name === field || name.startsWith(`${field}.`));
    return key ? errors[key] : undefined;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section aria-labelledby={id} className="bg-card text-card-foreground grid gap-4 rounded-xl border p-5">
            <h2 id={id} className="font-display text-lg font-semibold">
                {title}
            </h2>
            {children}
        </section>
    );
}

function Field({ htmlFor, label, error, children }: { htmlFor: string; label: string; error?: string; children: ReactNode }) {
    return (
        <div className="grid gap-2">
            <Label htmlFor={htmlFor}>{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

/** The vacancy as candidates see it, drawn from the form values as they are typed. */
function PreviewCard({ form, companyName, t }: { form: VacancyFormValues; companyName: string | null; t: TranslateFn }) {
    const tags = previewTags(form, t);
    const salary = previewSalary(form);
    const skills = form.required_skills.filter((skill) => skill.trim() !== '');
    const languages = form.languages.filter((language) => language.trim() !== '');

    return (
        <section aria-labelledby="vacancy-preview-title" className="bg-card text-card-foreground grid gap-4 rounded-xl border p-5">
            <h2 id="vacancy-preview-title" className="font-display text-lg font-semibold">
                {t('Preview')}
            </h2>
            <div className="flex gap-3">
                <div
                    aria-hidden
                    className="bg-muted text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded-lg text-sm font-semibold"
                >
                    {companyInitials(companyName)}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="font-semibold break-words">{form.title.trim() !== '' ? form.title : t('Title')}</p>
                    <p className="text-muted-foreground mt-0.5 text-sm">
                        {[companyName, form.location.trim() !== '' ? form.location : null].filter(Boolean).join(' · ')}
                    </p>
                </div>
            </div>
            {salary && <VacancySalary original={salary} variant="compact" />}
            {tags.length > 0 && (
                <ul className="flex flex-wrap gap-1.5" aria-label={t('Tags')}>
                    {tags.map((tag) => (
                        <li key={tag}>
                            <Badge variant="outline">{tag}</Badge>
                        </li>
                    ))}
                </ul>
            )}
            {skills.length > 0 && (
                <ul className="flex flex-wrap gap-1.5" aria-label={t('Required skills')}>
                    {skills.map((skill) => (
                        <li key={skill}>
                            <Badge variant="secondary">{skill}</Badge>
                        </li>
                    ))}
                </ul>
            )}
            {languages.length > 0 && (
                <p className="text-muted-foreground text-sm">{t('Languages: :languages', { languages: languages.join(', ') })}</p>
            )}
            {form.description.trim() !== '' && <p className="text-muted-foreground line-clamp-4 text-sm whitespace-pre-line">{form.description}</p>}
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
        work_type: vacancy?.work_type ?? '',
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

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={editing ? t('Edit vacancy') : t('New vacancy')} />
            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
                <header className="space-y-1">
                    <h1 className="font-display text-2xl font-semibold">{editing ? t('Edit vacancy') : t('Post a vacancy')}</h1>
                    <p className="text-text-secondary text-sm">
                        {company ? t('For :company', { company: company.name }) : t('Create your company first')}
                    </p>
                </header>

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
                    <form onSubmit={submit} className="grid min-w-0 gap-6" aria-busy={processing}>
                        <Section id="vacancy-role" title={t('The role')}>
                            <Field htmlFor="title" label={t('Title')} error={errorFor('title')}>
                                <Input
                                    id="title"
                                    required
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    placeholder={t('e.g. Senior Frontend Engineer')}
                                    aria-invalid={errorFor('title') ? true : undefined}
                                />
                            </Field>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field htmlFor="seniority" label={t('Seniority')} error={errorFor('seniority')}>
                                    <SimpleSelect
                                        id="seniority"
                                        className="w-full"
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
                                <Field htmlFor="location" label={t('Location')} error={errorFor('location')}>
                                    <Input
                                        id="location"
                                        value={data.location}
                                        onChange={(e) => setData('location', e.target.value)}
                                        placeholder={t('Chișinău')}
                                    />
                                </Field>
                            </div>

                            <div className="grid gap-2">
                                <span id="work-type-label" className="text-sm leading-none font-medium">
                                    {t('Work type')}
                                </span>
                                <SegmentedControl
                                    aria-labelledby="work-type-label"
                                    value={data.work_type}
                                    onChange={(v) => setData('work_type', v)}
                                    options={WORK_TYPES.map((value) => ({ value, label: vacancyTagLabel(value, t) }))}
                                />
                                <InputError message={errorFor('work_type')} />
                            </div>

                            <div className="grid gap-2">
                                <span id="employment-type-label" className="text-sm leading-none font-medium">
                                    {t('Employment')}
                                </span>
                                <SegmentedControl
                                    aria-labelledby="employment-type-label"
                                    value={data.employment_type}
                                    onChange={(v) => setData('employment_type', v)}
                                    options={EMPLOYMENT_TYPES.map((value) => ({ value, label: employmentLabels[value] }))}
                                />
                                <InputError message={errorFor('employment_type')} />
                            </div>
                        </Section>

                        <Section id="vacancy-salary" title={t('Salary')}>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <Field htmlFor="salary_min" label={t('Salary from')} error={errorFor('salary_min')}>
                                    <NumberInput
                                        id="salary_min"
                                        min={0}
                                        step={100}
                                        prefix={data.currency}
                                        value={data.salary_min}
                                        onChange={(v) => setData('salary_min', v)}
                                    />
                                </Field>
                                <Field htmlFor="salary_max" label={t('Salary to')} error={errorFor('salary_max')}>
                                    <NumberInput
                                        id="salary_max"
                                        min={0}
                                        step={100}
                                        prefix={data.currency}
                                        value={data.salary_max}
                                        onChange={(v) => setData('salary_max', v)}
                                    />
                                </Field>
                                <Field htmlFor="currency" label={t('Currency')} error={errorFor('currency')}>
                                    <SimpleSelect
                                        id="currency"
                                        className="w-full"
                                        value={data.currency}
                                        onChange={(v) => setData('currency', v)}
                                        options={[
                                            { value: 'EUR', label: 'EUR' },
                                            { value: 'USD', label: 'USD' },
                                            { value: 'MDL', label: 'MDL' },
                                        ]}
                                    />
                                </Field>
                            </div>
                        </Section>

                        <Section id="vacancy-needs" title={t('What you need')}>
                            <Field htmlFor="skills" label={t('Required skills')} error={errorFor('required_skills')}>
                                <ChipInput
                                    id="skills"
                                    value={data.required_skills}
                                    onChange={(v) => setData('required_skills', v)}
                                    placeholder="React, TypeScript"
                                />
                            </Field>
                            <Field htmlFor="tech" label={t('Technologies')} error={errorFor('technologies')}>
                                <ChipInput
                                    id="tech"
                                    value={data.technologies}
                                    onChange={(v) => setData('technologies', v)}
                                    placeholder="Next.js, Docker"
                                />
                            </Field>
                            <Field htmlFor="languages" label={t('Languages')} error={errorFor('languages')}>
                                <ChipInput
                                    id="languages"
                                    value={data.languages}
                                    onChange={(v) => setData('languages', v)}
                                    placeholder={t('English, Romanian')}
                                />
                            </Field>
                        </Section>

                        <Section id="vacancy-description" title={t('Description')}>
                            <Field htmlFor="description" label={t('Description')} error={errorFor('description')}>
                                <textarea
                                    id="description"
                                    required
                                    rows={10}
                                    className={textareaClass}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    aria-invalid={errorFor('description') ? true : undefined}
                                />
                            </Field>
                        </Section>

                        <div className="flex items-center gap-3">
                            <Button type="submit" variant="cta" disabled={processing || !company}>
                                {editing ? t('Save changes') : t('Create draft')}
                            </Button>
                            {!editing && (
                                <p className="text-muted-foreground text-sm">{t('Created as a draft — publish from the vacancies list.')}</p>
                            )}
                        </div>
                    </form>

                    <aside className="grid gap-6 lg:sticky lg:top-24" aria-label={t('Preview')}>
                        <PreviewCard form={data} companyName={company?.name ?? null} t={t} />
                    </aside>
                </div>
            </div>
        </AppLayout>
    );
}

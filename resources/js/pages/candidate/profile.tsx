import ChipInput from '@/components/chip-input';
import InputError from '@/components/input-error';
import NumberInput from '@/components/number-input';
import SegmentedControl from '@/components/segmented-control';
import SimpleSelect from '@/components/simple-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { addChips } from '@/lib/input-logic';
import { matchFactorDescription, matchFactorLabel, vacancyTagLabel } from '@/lib/labels';
import { profileStrengthPercent } from '@/lib/shell-nav';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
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
    work_type: string | null;
    preferred_locations: string[];
}

interface ProfileProps {
    profile: ProfileData | null;
    /** Percent of six fields filled, from the saved profile. */
    strength: number;
    /** Common required skills in published vacancies that the saved profile does not list. */
    suggestions: string[];
}

const WORK_TYPES = ['remote', 'hybrid', 'office'] as const;
const MATCH_FACTORS = ['skills', 'stack', 'languages', 'seniority'] as const;

const textareaClass =
    'border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] duration-200 ease-in-out outline-none focus-visible:ring-[3px] aria-invalid:border-destructive';

/** First message for `field` or any of its array items (`skills.0`). */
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

export default function CandidateProfile({ profile, strength, suggestions }: ProfileProps) {
    const { t } = useT();
    const currency = (usePage<{ settings?: { currency?: string } }>().props.settings?.currency ?? 'EUR').toUpperCase();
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
        work_type: profile?.work_type ?? '',
        preferred_locations: profile?.preferred_locations ?? ([] as string[]),
    });

    const strengthPercent = profileStrengthPercent(strength) ?? 0;
    const taken = new Set(data.skills.map((skill) => skill.toLowerCase()));
    const visibleSuggestions = suggestions.filter((skill) => !taken.has(skill.toLowerCase()));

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
            work_type: formData.work_type || null,
            preferred_locations: formData.preferred_locations,
        }));

        put('/profile', { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('My profile')} />
            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
                <header className="space-y-1">
                    <h1 className="font-display text-2xl font-semibold">{t('My profile')}</h1>
                    <p className="text-text-secondary text-sm">{t('Your skills and preferences power job matching and your personalized feed')}</p>
                </header>

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                    <form onSubmit={submit} className="grid gap-6" aria-busy={processing}>
                        <Section id="profile-about" title={t('About you')}>
                            <Field htmlFor="headline" label={t('Headline')} error={errorFor('headline')}>
                                <Input
                                    id="headline"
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

                        <Section id="profile-experience" title={t('Experience and preferences')}>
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
                                <Field htmlFor="years" label={t('Years of experience')} error={errorFor('years_experience')}>
                                    <NumberInput
                                        id="years"
                                        min={0}
                                        max={60}
                                        value={data.years_experience}
                                        onChange={(v) => setData('years_experience', v)}
                                    />
                                </Field>
                            </div>

                            <Field htmlFor="preferred_locations" label={t('Location')} error={errorFor('preferred_locations')}>
                                <ChipInput
                                    id="preferred_locations"
                                    value={data.preferred_locations}
                                    onChange={(v) => setData('preferred_locations', v)}
                                    placeholder="Chișinău, Remote"
                                />
                            </Field>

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

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field htmlFor="salary_min" label={t('Salary from')} error={errorFor('salary_min')}>
                                    <NumberInput
                                        id="salary_min"
                                        min={0}
                                        step={100}
                                        prefix={currency}
                                        value={data.salary_min}
                                        onChange={(v) => setData('salary_min', v)}
                                    />
                                    <p className="text-text-secondary text-xs">/ {t('per month')}</p>
                                </Field>
                                <Field htmlFor="salary_max" label={t('Salary to')} error={errorFor('salary_max')}>
                                    <NumberInput
                                        id="salary_max"
                                        min={0}
                                        step={100}
                                        prefix={currency}
                                        value={data.salary_max}
                                        onChange={(v) => setData('salary_max', v)}
                                    />
                                    <p className="text-text-secondary text-xs">/ {t('per month')}</p>
                                </Field>
                            </div>
                        </Section>

                        <Section id="profile-skills" title={t('Skills, stack and languages')}>
                            <Field htmlFor="skills" label={t('Skills')} error={errorFor('skills')}>
                                <ChipInput
                                    id="skills"
                                    value={data.skills}
                                    onChange={(v) => setData('skills', v)}
                                    placeholder="React, TypeScript, CSS"
                                />
                            </Field>
                            {visibleSuggestions.length > 0 && (
                                <div className="grid gap-2" role="group" aria-labelledby="skill-suggestions-label">
                                    <span id="skill-suggestions-label" className="text-text-secondary text-sm">
                                        {t('Suggested skills')}
                                    </span>
                                    <ul className="flex flex-wrap gap-2">
                                        {visibleSuggestions.map((skill) => (
                                            <li key={skill}>
                                                <button
                                                    type="button"
                                                    onClick={() => setData('skills', addChips(data.skills, skill))}
                                                    className="border-input hover:bg-accent focus-visible:ring-ring/50 inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm outline-none focus-visible:ring-[3px]"
                                                >
                                                    <Plus aria-hidden className="size-3.5" />
                                                    <span className="sr-only">{t('Add')} </span>
                                                    {skill}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            <Field htmlFor="technologies" label={t('Stack')} error={errorFor('technologies')}>
                                <ChipInput
                                    id="technologies"
                                    value={data.technologies}
                                    onChange={(v) => setData('technologies', v)}
                                    placeholder="Next.js, Vite, Docker"
                                />
                            </Field>
                            <Field htmlFor="languages" label={t('Languages')} error={errorFor('languages')}>
                                <ChipInput
                                    id="languages"
                                    value={data.languages}
                                    onChange={(v) => setData('languages', v)}
                                    placeholder={t('Romanian, English')}
                                />
                            </Field>
                        </Section>

                        <Section id="profile-portfolio" title={t('Portfolio')}>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <Field htmlFor="github" label="GitHub" error={errorFor('github_url')}>
                                    <Input
                                        id="github"
                                        value={data.github_url}
                                        onChange={(e) => setData('github_url', e.target.value)}
                                        placeholder="https://github.com/…"
                                        aria-invalid={errorFor('github_url') ? true : undefined}
                                    />
                                </Field>
                                <Field htmlFor="linkedin" label="LinkedIn" error={errorFor('linkedin_url')}>
                                    <Input
                                        id="linkedin"
                                        value={data.linkedin_url}
                                        onChange={(e) => setData('linkedin_url', e.target.value)}
                                        placeholder="https://linkedin.com/in/…"
                                        aria-invalid={errorFor('linkedin_url') ? true : undefined}
                                    />
                                </Field>
                                <Field htmlFor="portfolio" label={t('Portfolio')} error={errorFor('portfolio_url')}>
                                    <Input
                                        id="portfolio"
                                        value={data.portfolio_url}
                                        onChange={(e) => setData('portfolio_url', e.target.value)}
                                        placeholder="https://…"
                                        aria-invalid={errorFor('portfolio_url') ? true : undefined}
                                    />
                                </Field>
                            </div>
                        </Section>

                        <div className="flex items-center gap-4">
                            <Button type="submit" variant="cta" disabled={processing}>
                                {t('Save profile')}
                            </Button>
                            <div role="status" aria-live="polite">
                                <Transition
                                    show={recentlySuccessful}
                                    enter="transition ease-in-out"
                                    enterFrom="opacity-0"
                                    leave="transition ease-in-out"
                                    leaveTo="opacity-0"
                                >
                                    <p className="text-text-secondary text-sm">{t('Saved')}</p>
                                </Transition>
                            </div>
                        </div>
                    </form>

                    <div className="grid gap-6 lg:sticky lg:top-24">
                        <section aria-labelledby="profile-strength-heading" className="bg-card text-card-foreground rounded-xl border p-5">
                            <div className="flex items-baseline justify-between gap-2">
                                <h2 id="profile-strength-heading" className="font-display text-lg font-semibold">
                                    {t('Profile strength')}
                                </h2>
                                <span className="num text-text-secondary text-sm">{strengthPercent}%</span>
                            </div>
                            <div
                                role="progressbar"
                                aria-labelledby="profile-strength-heading"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={strengthPercent}
                                className="bg-border mt-3 h-1.5 w-full overflow-hidden rounded-full"
                            >
                                <div className="bg-brand h-full rounded-full" style={{ width: `${strengthPercent}%` }} />
                            </div>
                        </section>

                        <aside aria-labelledby="match-scored-heading" className="bg-card text-card-foreground rounded-xl border p-5">
                            <h2 id="match-scored-heading" className="font-display text-lg font-semibold">
                                {t('How your match is scored')}
                            </h2>
                            <ul className="mt-4 grid gap-3">
                                {MATCH_FACTORS.map((factor) => (
                                    <li key={factor} className="grid gap-0.5 text-sm">
                                        <span className="font-medium">{matchFactorLabel(factor, t)}</span>
                                        <span className="text-text-secondary">{matchFactorDescription(factor, t)}</span>
                                    </li>
                                ))}
                            </ul>
                        </aside>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

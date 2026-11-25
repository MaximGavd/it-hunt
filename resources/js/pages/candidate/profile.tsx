import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import NumberInput from '@/components/number-input';
import SimpleSelect from '@/components/simple-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { vacancyTagLabel } from '@/lib/labels';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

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
}

const toCsv = (arr: string[] | undefined) => (arr ?? []).join(', ');
const fromCsv = (value: string) =>
    value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

export default function CandidateProfile({ profile }: { profile: ProfileData | null }) {
    const { t } = useT();
    const { data, setData, put, processing, errors, recentlySuccessful, transform, clearErrors } = useForm({
        headline: profile?.headline ?? '',
        bio: profile?.bio ?? '',
        seniority: profile?.seniority ?? '',
        years_experience: profile?.years_experience ?? ('' as number | ''),
        skills_csv: toCsv(profile?.skills),
        technologies_csv: toCsv(profile?.technologies),
        languages_csv: toCsv(profile?.languages),
        github_url: profile?.github_url ?? '',
        linkedin_url: profile?.linkedin_url ?? '',
        portfolio_url: profile?.portfolio_url ?? '',
        salary_min: profile?.salary_min ?? ('' as number | ''),
        salary_max: profile?.salary_max ?? ('' as number | ''),
        work_type: profile?.work_type ?? '',
    });

    useResetErrorsOnLocaleChange({ clearErrors });

    const breadcrumbs: BreadcrumbItem[] = [{ title: t('My profile'), href: '/profile' }];

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        // Transform CSV fields to arrays; empty strings to null.
        transform((formData) => ({
            headline: formData.headline || null,
            bio: formData.bio || null,
            seniority: formData.seniority || null,
            years_experience: formData.years_experience === '' ? null : Number(formData.years_experience),
            skills: fromCsv(formData.skills_csv),
            technologies: fromCsv(formData.technologies_csv),
            languages: fromCsv(formData.languages_csv),
            github_url: formData.github_url || null,
            linkedin_url: formData.linkedin_url || null,
            portfolio_url: formData.portfolio_url || null,
            salary_min: formData.salary_min === '' ? null : Number(formData.salary_min),
            salary_max: formData.salary_max === '' ? null : Number(formData.salary_max),
            work_type: formData.work_type || null,
        }));

        put('/profile', { preserveScroll: true });
    };

    const textareaClass =
        'rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('My profile')} />
            <div className="max-w-2xl space-y-6 px-4 py-6">
                <HeadingSmall
                    title={t('Candidate profile')}
                    description={t('Your skills and preferences power job matching and your personalized feed')}
                />

                <form onSubmit={submit} className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="headline">{t('Headline')}</Label>
                        <Input
                            id="headline"
                            value={data.headline}
                            onChange={(e) => setData('headline', e.target.value)}
                            placeholder={t('e.g. Frontend Developer (React/TypeScript)')}
                        />
                        <InputError message={errors.headline} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="bio">{t('About')}</Label>
                        <textarea id="bio" rows={4} className={textareaClass} value={data.bio} onChange={(e) => setData('bio', e.target.value)} />
                        <InputError message={errors.bio} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="seniority">{t('Seniority')}</Label>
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
                            <InputError message={errors.seniority} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="years">{t('Years of experience')}</Label>
                            <NumberInput id="years" min={0} max={60} value={data.years_experience} onChange={(v) => setData('years_experience', v)} />
                            <InputError message={errors.years_experience} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="skills">{t('Skills (comma-separated)')}</Label>
                        <Input
                            id="skills"
                            value={data.skills_csv}
                            onChange={(e) => setData('skills_csv', e.target.value)}
                            placeholder="React, TypeScript, CSS"
                        />
                        <InputError message={errors.skills_csv} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="technologies">{t('Technologies (comma-separated)')}</Label>
                        <Input
                            id="technologies"
                            value={data.technologies_csv}
                            onChange={(e) => setData('technologies_csv', e.target.value)}
                            placeholder="Next.js, Vite, Docker"
                        />
                        <InputError message={errors.technologies_csv} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="languages">{t('Languages (comma-separated)')}</Label>
                        <Input
                            id="languages"
                            value={data.languages_csv}
                            onChange={(e) => setData('languages_csv', e.target.value)}
                            placeholder={t('Romanian, English')}
                        />
                        <InputError message={errors.languages_csv} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="grid gap-2">
                            <Label htmlFor="github">GitHub</Label>
                            <Input
                                id="github"
                                value={data.github_url}
                                onChange={(e) => setData('github_url', e.target.value)}
                                placeholder="https://github.com/…"
                            />
                            <InputError message={errors.github_url} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="linkedin">LinkedIn</Label>
                            <Input
                                id="linkedin"
                                value={data.linkedin_url}
                                onChange={(e) => setData('linkedin_url', e.target.value)}
                                placeholder="https://linkedin.com/in/…"
                            />
                            <InputError message={errors.linkedin_url} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="portfolio">{t('Portfolio')}</Label>
                            <Input
                                id="portfolio"
                                value={data.portfolio_url}
                                onChange={(e) => setData('portfolio_url', e.target.value)}
                                placeholder="https://…"
                            />
                            <InputError message={errors.portfolio_url} />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="grid gap-2">
                            <Label htmlFor="salary_min">{t('Salary from')}</Label>
                            <NumberInput id="salary_min" min={0} step={100} value={data.salary_min} onChange={(v) => setData('salary_min', v)} />
                            <InputError message={errors.salary_min} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="salary_max">{t('Salary to')}</Label>
                            <NumberInput id="salary_max" min={0} step={100} value={data.salary_max} onChange={(v) => setData('salary_max', v)} />
                            <InputError message={errors.salary_max} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="work_type">{t('Work type')}</Label>
                            <SimpleSelect
                                id="work_type"
                                className="w-full"
                                value={data.work_type}
                                onChange={(v) => setData('work_type', v)}
                                placeholder="—"
                                options={[
                                    { value: '', label: '—' },
                                    { value: 'remote', label: vacancyTagLabel('remote', t) },
                                    { value: 'hybrid', label: vacancyTagLabel('hybrid', t) },
                                    { value: 'office', label: vacancyTagLabel('office', t) },
                                ]}
                            />
                            <InputError message={errors.work_type} />
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <Button type="submit" variant="cta" disabled={processing}>
                            {t('Save profile')}
                        </Button>
                        <Transition
                            show={recentlySuccessful}
                            enter="transition ease-in-out"
                            enterFrom="opacity-0"
                            leave="transition ease-in-out"
                            leaveTo="opacity-0"
                        >
                            <p className="text-sm text-neutral-600">{t('Saved')}</p>
                        </Transition>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

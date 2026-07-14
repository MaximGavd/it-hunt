import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import NumberInput from '@/components/number-input';
import SimpleSelect from '@/components/simple-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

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

const toCsv = (arr: string[] | undefined) => (arr ?? []).join(', ');
const fromCsv = (value: string) =>
    value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

export default function VacancyForm({ company, vacancy }: Props) {
    const editing = vacancy !== null;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Vacancies', href: '/employer/vacancies' },
        { title: editing ? 'Edit vacancy' : 'New vacancy', href: '#' },
    ];

    const { data, setData, post, put, processing, errors, transform } = useForm({
        title: vacancy?.title ?? '',
        description: vacancy?.description ?? '',
        required_skills_csv: toCsv(vacancy?.required_skills),
        technologies_csv: toCsv(vacancy?.technologies),
        seniority: vacancy?.seniority ?? '',
        languages_csv: toCsv(vacancy?.languages),
        salary_min: vacancy?.salary_min ?? ('' as number | ''),
        salary_max: vacancy?.salary_max ?? ('' as number | ''),
        currency: vacancy?.currency ?? 'EUR',
        work_type: vacancy?.work_type ?? '',
        employment_type: vacancy?.employment_type ?? '',
        location: vacancy?.location ?? '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        transform((f) => ({
            title: f.title,
            description: f.description,
            required_skills: fromCsv(f.required_skills_csv),
            technologies: fromCsv(f.technologies_csv),
            seniority: f.seniority || null,
            languages: fromCsv(f.languages_csv),
            salary_min: f.salary_min === '' ? null : Number(f.salary_min),
            salary_max: f.salary_max === '' ? null : Number(f.salary_max),
            currency: f.currency || null,
            work_type: f.work_type || null,
            employment_type: f.employment_type || null,
            location: f.location || null,
        }));

        if (editing) {
            put(`/employer/vacancies/${vacancy.id}`, { preserveScroll: true });
        } else {
            post('/employer/vacancies');
        }
    };

    const textareaClass =
        'rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={editing ? 'Edit vacancy' : 'New vacancy'} />
            <div className="max-w-2xl space-y-6 px-4 py-6">
                <HeadingSmall
                    title={editing ? 'Edit vacancy' : 'Post a vacancy'}
                    description={company ? `For ${company.name}` : 'Create your company first'}
                />

                <form onSubmit={submit} className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="title">Title</Label>
                        <Input id="title" required value={data.title} onChange={(e) => setData('title', e.target.value)} placeholder="e.g. Senior Frontend Engineer" />
                        <InputError message={errors.title} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description">Description</Label>
                        <textarea
                            id="description"
                            required
                            rows={8}
                            className={textareaClass}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                        />
                        <InputError message={errors.description} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="skills">Required skills (comma-separated)</Label>
                            <Input id="skills" value={data.required_skills_csv} onChange={(e) => setData('required_skills_csv', e.target.value)} placeholder="React, TypeScript" />
                            <InputError message={errors.required_skills_csv} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="tech">Technologies (comma-separated)</Label>
                            <Input id="tech" value={data.technologies_csv} onChange={(e) => setData('technologies_csv', e.target.value)} placeholder="Next.js, Docker" />
                            <InputError message={errors.technologies_csv} />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="grid gap-2">
                            <Label htmlFor="seniority">Seniority</Label>
                            <SimpleSelect
                                id="seniority"
                                className="w-full"
                                value={data.seniority}
                                onChange={(v) => setData('seniority', v)}
                                placeholder="—"
                                options={[
                                    { value: '', label: '—' },
                                    { value: 'junior', label: 'Junior' },
                                    { value: 'mid', label: 'Mid' },
                                    { value: 'senior', label: 'Senior' },
                                    { value: 'lead', label: 'Lead' },
                                ]}
                            />
                            <InputError message={errors.seniority} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="work_type">Work type</Label>
                            <SimpleSelect
                                id="work_type"
                                className="w-full"
                                value={data.work_type}
                                onChange={(v) => setData('work_type', v)}
                                placeholder="—"
                                options={[
                                    { value: '', label: '—' },
                                    { value: 'remote', label: 'Remote' },
                                    { value: 'hybrid', label: 'Hybrid' },
                                    { value: 'office', label: 'Office' },
                                ]}
                            />
                            <InputError message={errors.work_type} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="employment_type">Employment</Label>
                            <SimpleSelect
                                id="employment_type"
                                className="w-full"
                                value={data.employment_type}
                                onChange={(v) => setData('employment_type', v)}
                                placeholder="—"
                                options={[
                                    { value: '', label: '—' },
                                    { value: 'full', label: 'Full-time' },
                                    { value: 'part', label: 'Part-time' },
                                    { value: 'contract', label: 'Contract' },
                                    { value: 'intern', label: 'Internship' },
                                ]}
                            />
                            <InputError message={errors.employment_type} />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-4">
                        <div className="grid gap-2">
                            <Label htmlFor="salary_min">Salary from</Label>
                            <NumberInput id="salary_min" min={0} step={100} value={data.salary_min} onChange={(v) => setData('salary_min', v)} />
                            <InputError message={errors.salary_min} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="salary_max">Salary to</Label>
                            <NumberInput id="salary_max" min={0} step={100} value={data.salary_max} onChange={(v) => setData('salary_max', v)} />
                            <InputError message={errors.salary_max} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="currency">Currency</Label>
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
                            <InputError message={errors.currency} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="location">Location</Label>
                            <Input id="location" value={data.location} onChange={(e) => setData('location', e.target.value)} placeholder="Chișinău" />
                            <InputError message={errors.location} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="languages">Languages (comma-separated)</Label>
                        <Input id="languages" value={data.languages_csv} onChange={(e) => setData('languages_csv', e.target.value)} placeholder="English, Romanian" />
                        <InputError message={errors.languages_csv} />
                    </div>

                    <div className="flex items-center gap-3">
                        <Button type="submit" variant="cta" disabled={processing || !company}>
                            {editing ? 'Save changes' : 'Create draft'}
                        </Button>
                        {!editing && <p className="text-sm text-muted-foreground">Created as a draft — publish from the vacancies list.</p>}
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

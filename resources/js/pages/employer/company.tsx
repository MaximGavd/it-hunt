import InputError from '@/components/input-error';
import SimpleSelect from '@/components/simple-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { companyPreview, companyWording, verificationTimeline, type CompanyFormValues, type TimelineState } from '@/lib/company-form';
import { useFormat, useResetErrorsOnLocaleChange, useT, type TranslateFn } from '@/lib/i18n';
import { verificationStatusLabel } from '@/lib/labels';
import { companyInitials } from '@/lib/search-filters';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEventHandler, useRef, useState, type ChangeEvent, type ReactNode } from 'react';

interface CompanyData {
    id: number;
    name: string;
    description: string | null;
    size: string | null;
    website: string | null;
    mail: string | null;
    tel: string | null;
    logo_url: string | null;
    verification_status: 'pending' | 'verified' | 'rejected';
    verified_at: string | null;
}

const textareaClass =
    'border-input bg-field placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] duration-200 ease-in-out outline-none focus-visible:ring-[3px] aria-invalid:border-destructive';

const dotClass: Record<TimelineState, string> = {
    done: 'bg-success border-success text-background',
    current: 'bg-brand border-brand text-brand-foreground',
    rejected: 'bg-destructive border-destructive text-background',
    upcoming: 'bg-card border-border text-text-secondary',
};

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

/** Where the company stands in verification, from `verification_status` and `verified_at`. */
function VerificationTimeline({ company, t }: { company: CompanyData; t: TranslateFn }) {
    const format = useFormat();
    const words = companyWording(t);
    const steps = verificationTimeline(company.verification_status, company.verified_at);

    return (
        <section aria-labelledby="company-verification-title" className="bg-card text-card-foreground grid gap-4 rounded-xl border p-5">
            <div className="flex items-center justify-between gap-3">
                <h2 id="company-verification-title" className="font-display text-lg font-semibold">
                    {words.verification}
                </h2>
                <Badge variant={company.verification_status === 'verified' ? 'default' : 'secondary'}>
                    {verificationStatusLabel(company.verification_status, t)}
                </Badge>
            </div>
            <ol className="grid gap-4">
                {steps.map((step, index) => {
                    const label =
                        step.id === 'submitted'
                            ? t('Company')
                            : step.id === 'review'
                              ? words.review
                              : step.outcome === 'rejected'
                                ? t('Rejected')
                                : t('Verified');
                    const date = step.date !== null ? format.date(step.date, { dateStyle: 'medium' }) : '';
                    const status =
                        step.state === 'done'
                            ? t('Completed')
                            : step.state === 'current'
                              ? t('Current step')
                              : step.state === 'rejected'
                                ? t('Rejected')
                                : '';
                    const last = index === steps.length - 1;

                    return (
                        <li key={step.id} aria-current={step.state === 'current' ? 'step' : undefined} className="flex gap-3">
                            <div className="flex flex-col items-center">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'num flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                                        dotClass[step.state],
                                    )}
                                >
                                    {step.state === 'rejected' ? '×' : index + 1}
                                </span>
                                {last ? null : (
                                    <span
                                        aria-hidden="true"
                                        className={cn('mt-1 w-0.5 flex-1 rounded-full', step.state === 'done' ? 'bg-success' : 'bg-border')}
                                    />
                                )}
                            </div>
                            <div className="min-w-0 pb-1">
                                <p className={cn('text-sm font-medium', step.state === 'upcoming' && 'text-text-secondary')}>{label}</p>
                                {date !== '' && <p className="text-text-secondary num text-xs">{date}</p>}
                                {status !== '' && <span className="sr-only">{status}</span>}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

/** Logo upload: png, jpg or webp up to 2 MB. Sent on its own as soon as a file is chosen; the server checks type and size. */
function LogoUpload({ company, t }: { company: CompanyData | null; t: TranslateFn }) {
    const input = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | undefined>();

    if (company === null) {
        return <p className="text-text-secondary text-sm">{t('Create the company first, then add a logo.')}</p>;
    }

    const choose = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setError(undefined);
        router.post(
            `/employer/company/${company.id}/logo`,
            { logo: file },
            {
                forceFormData: true,
                preserveScroll: true,
                onStart: () => setUploading(true),
                onError: (bag) => setError(bag.logo),
                onFinish: () => {
                    setUploading(false);
                    if (input.current) input.current.value = '';
                },
            },
        );
    };

    return (
        <div className="grid gap-2">
            <Label htmlFor="logo">{t('Logo')}</Label>
            <div className="flex items-center gap-3">
                {company.logo_url ? (
                    <img src={company.logo_url} alt="" className="bg-muted size-11 shrink-0 rounded-lg object-cover" />
                ) : (
                    <div
                        aria-hidden
                        className="bg-muted text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded-lg text-sm font-semibold"
                    >
                        {companyInitials(company.name)}
                    </div>
                )}
                <Input
                    ref={input}
                    id="logo"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading}
                    onChange={choose}
                    aria-invalid={error ? true : undefined}
                    aria-describedby="logo-hint"
                />
            </div>
            <p id="logo-hint" className="text-text-secondary text-xs">
                {t('PNG, JPG or WebP, up to 2 MB.')}
            </p>
            <InputError message={error} />
        </div>
    );
}

/** The company as candidates see it, drawn from the form values as they are typed. */
function PreviewCard({ form, logoUrl, t }: { form: CompanyFormValues; logoUrl: string | null; t: TranslateFn }) {
    const preview = companyPreview(form);
    const words = companyWording(t);
    const meta = [preview.size ? t('Company size: :size', { size: preview.size }) : null, preview.website].filter(Boolean);
    const contact = [preview.mail, preview.tel].filter(Boolean);

    return (
        <section aria-labelledby="company-preview-title" className="bg-card text-card-foreground grid gap-4 rounded-xl border p-5">
            <h2 id="company-preview-title" className="font-display text-lg font-semibold">
                {words.preview}
            </h2>
            <div className="flex gap-3">
                {logoUrl ? (
                    <img src={logoUrl} alt="" className="bg-muted size-11 shrink-0 rounded-lg object-cover" />
                ) : (
                    <div
                        aria-hidden
                        className="bg-muted text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded-lg text-sm font-semibold"
                    >
                        {companyInitials(preview.name)}
                    </div>
                )}
                <div className="min-w-0 flex-1">
                    <p className="font-semibold break-words">{preview.name ?? t('Company name')}</p>
                    {meta.length > 0 && <p className="text-muted-foreground mt-0.5 text-sm break-words">{meta.join(' · ')}</p>}
                </div>
            </div>
            {preview.description && <p className="text-muted-foreground line-clamp-6 text-sm whitespace-pre-line">{preview.description}</p>}
            {contact.length > 0 && (
                <ul className="text-muted-foreground grid gap-1 text-sm" aria-label={t('Contact')}>
                    {contact.map((item) => (
                        <li key={item} className="break-words">
                            {item}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export default function Company({ company }: { company: CompanyData | null }) {
    const { t } = useT();
    const words = companyWording(t);
    const { data, setData, post, processing, errors, recentlySuccessful, clearErrors } = useForm({
        name: company?.name ?? '',
        description: company?.description ?? '',
        size: company?.size ?? '',
        website: company?.website ?? '',
        mail: company?.mail ?? '',
        tel: company?.tel ?? '',
    });

    useResetErrorsOnLocaleChange({ clearErrors });

    const breadcrumbs: BreadcrumbItem[] = [{ title: t('Company'), href: '/employer/company' }];

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post('/employer/company', { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Company profile')} />
            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
                <header className="space-y-1">
                    <h1 className="font-display text-2xl font-semibold">{t('Company profile')}</h1>
                    <p className="text-text-secondary text-sm">{t('Your company page and hiring identity')}</p>
                </header>

                {company && company.verification_status !== 'verified' && (
                    <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                        {t(
                            'Your company is awaiting verification. You can create draft vacancies now; publishing unlocks once an administrator verifies the company.',
                        )}
                    </p>
                )}

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
                    <form onSubmit={submit} className="grid min-w-0 gap-6" aria-busy={processing}>
                        <Section id="company-identity" title={words.identity}>
                            <LogoUpload company={company} t={t} />

                            <Field htmlFor="name" label={t('Company name')} error={errors.name}>
                                <Input
                                    id="name"
                                    required
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    aria-invalid={errors.name ? true : undefined}
                                />
                            </Field>

                            <Field htmlFor="description" label={t('Description')} error={errors.description}>
                                <textarea
                                    id="description"
                                    rows={5}
                                    className={textareaClass}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    aria-invalid={errors.description ? true : undefined}
                                />
                            </Field>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field htmlFor="size" label={t('Company size')} error={errors.size}>
                                    <SimpleSelect
                                        id="size"
                                        className="w-full"
                                        value={data.size}
                                        onChange={(v) => setData('size', v)}
                                        placeholder="—"
                                        options={[
                                            { value: '', label: '—' },
                                            { value: '1-10', label: '1–10' },
                                            { value: '11-50', label: '11–50' },
                                            { value: '51-200', label: '51–200' },
                                            { value: '201-500', label: '201–500' },
                                            { value: '500+', label: '500+' },
                                        ]}
                                    />
                                </Field>
                                <Field htmlFor="website" label={t('Website')} error={errors.website}>
                                    <Input
                                        id="website"
                                        value={data.website}
                                        onChange={(e) => setData('website', e.target.value)}
                                        placeholder="https://…"
                                        aria-invalid={errors.website ? true : undefined}
                                    />
                                </Field>
                            </div>
                        </Section>

                        <Section id="company-contact" title={words.contact}>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field htmlFor="mail" label={t('Contact email')} error={errors.mail}>
                                    <Input
                                        id="mail"
                                        type="email"
                                        value={data.mail}
                                        onChange={(e) => setData('mail', e.target.value)}
                                        aria-invalid={errors.mail ? true : undefined}
                                    />
                                </Field>
                                <Field htmlFor="tel" label={t('Phone')} error={errors.tel}>
                                    <Input
                                        id="tel"
                                        value={data.tel}
                                        onChange={(e) => setData('tel', e.target.value)}
                                        placeholder="+373 …"
                                        aria-invalid={errors.tel ? true : undefined}
                                    />
                                </Field>
                            </div>
                        </Section>

                        <div className="flex items-center gap-4">
                            <Button type="submit" variant="cta" disabled={processing}>
                                {company ? t('Save company') : t('Create company')}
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

                    <aside className="grid gap-6 lg:sticky lg:top-24" aria-label={words.preview}>
                        {company && <VerificationTimeline company={company} t={t} />}
                        <PreviewCard form={data} logoUrl={company?.logo_url ?? null} t={t} />
                    </aside>
                </div>
            </div>
        </AppLayout>
    );
}

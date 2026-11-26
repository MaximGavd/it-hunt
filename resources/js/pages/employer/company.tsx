import InputError from '@/components/input-error';
import SimpleSelect from '@/components/simple-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import {
    companyPreview,
    companyWebsiteHost,
    companyWording,
    verificationTimeline,
    type CompanyFormValues,
    type TimelineState,
} from '@/lib/company-form';
import { useFormat, useResetErrorsOnLocaleChange, useT, type TranslateFn } from '@/lib/i18n';
import { companyInitials } from '@/lib/search-filters';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, router, useForm } from '@inertiajs/react';
import { Check } from 'lucide-react';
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

/** The board's 48 px field: dark well, 10 px radius, blue focus ring. */
const fieldClass =
    'h-12 w-full rounded-[10px] border-[#262630] bg-field px-4 text-[15px] shadow-none hover:border-[#3a3a46] md:text-[15px] focus-visible:border-[#262630] focus-visible:ring-2 focus-visible:ring-accent-blue';
const textareaClass =
    'placeholder:text-muted-foreground focus-visible:ring-accent-blue aria-invalid:border-destructive bg-field block w-full resize-y rounded-[10px] border border-[#262630] px-4 py-3 text-[15px] leading-[1.6] transition-[border-color] duration-200 ease-in-out outline-none hover:border-[#3a3a46] focus-visible:ring-2';
const labelClass = 'text-sm font-medium text-[#c9c9d1]';
const cardClass = 'flex flex-col rounded-[18px] border border-[#23232c] bg-[#131319] text-card-foreground';
/** The board's company mark: a blue-tinted tile with the initials. */
const markClass = 'font-display flex shrink-0 items-center justify-center bg-[#1f2a44] font-semibold text-[#8db5ff]';

const dotClass: Record<TimelineState, string> = {
    done: 'bg-success border-success text-[#0b0b0f]',
    current: 'bg-brand border-brand text-brand-foreground',
    rejected: 'bg-destructive border-destructive text-background',
    upcoming: 'bg-card border-border text-text-secondary',
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section aria-labelledby={id} className={cn(cardClass, 'gap-[18px] p-7')}>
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

/** The company size as the board writes it: "51–200 people". */
function sizeLabel(size: string, t: TranslateFn): string {
    return t(':size people', { size: size.replace('-', '–') });
}

/** Where the company stands in verification, from `verification_status` and `verified_at`. */
function VerificationTimeline({ company, t }: { company: CompanyData; t: TranslateFn }) {
    const format = useFormat();
    const words = companyWording(t);
    const steps = verificationTimeline(company.verification_status, company.verified_at);

    return (
        <section aria-labelledby="company-verification-title" className={cn(cardClass, 'gap-[18px] p-6')}>
            <h2 id="company-verification-title" className="font-display text-[17px] font-semibold">
                {words.verification}
            </h2>
            <ol className="flex flex-col">
                {steps.map((step, index) => {
                    const label =
                        step.id === 'submitted'
                            ? t('Company created')
                            : step.id === 'review'
                              ? words.review
                              : step.outcome === 'rejected'
                                ? t('Rejected')
                                : t('Verified');
                    const date = step.date !== null ? format.date(step.date, { day: 'numeric', month: 'short' }) : '';
                    const status =
                        step.state === 'done'
                            ? t('Completed')
                            : step.state === 'current'
                              ? t('Current step')
                              : step.state === 'rejected'
                                ? t('Rejected')
                                : '';
                    const last = index === steps.length - 1;
                    const outcomeDone = step.id === 'outcome' && step.state === 'done';

                    return (
                        <li key={step.id} aria-current={step.state === 'current' ? 'step' : undefined} className="flex gap-3.5">
                            <div className="flex flex-col items-center">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'num flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                                        dotClass[step.state],
                                    )}
                                >
                                    {step.state === 'done' ? (
                                        <Check className="size-3" strokeWidth={3.5} />
                                    ) : step.state === 'rejected' ? (
                                        '×'
                                    ) : (
                                        index + 1
                                    )}
                                </span>
                                {last ? null : (
                                    <span aria-hidden="true" className={cn('h-7 w-0.5', step.state === 'done' ? 'bg-success' : 'bg-border')} />
                                )}
                            </div>
                            <div className="flex min-w-0 flex-col gap-0.5 pt-0.5">
                                <p
                                    className={cn(
                                        'text-sm font-medium',
                                        outcomeDone && 'text-success font-semibold',
                                        step.state === 'upcoming' && 'text-text-secondary',
                                    )}
                                >
                                    {label}
                                </p>
                                {date !== '' && <p className="num text-xs text-[#8b8b96]">{date}</p>}
                                {outcomeDone && <p className="text-xs text-[#8b8b96]">{t('Publishing unlocked')}</p>}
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
function LogoUpload({ company, name, t }: { company: CompanyData | null; name: string; t: TranslateFn }) {
    const input = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | undefined>();

    const choose = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || company === null) return;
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
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-[18px]">
                {company?.logo_url ? (
                    <img src={company.logo_url} alt="" className="bg-muted size-20 shrink-0 rounded-[18px] object-cover" />
                ) : (
                    <span aria-hidden className={cn(markClass, 'size-20 rounded-[18px] text-[26px]')}>
                        {companyInitials(company?.name ?? name)}
                    </span>
                )}
                <div className="flex flex-col gap-2">
                    {company === null ? (
                        <p className="text-[13px] text-[#8b8b96]">{t('Create the company first, then add a logo.')}</p>
                    ) : (
                        <>
                            <input
                                ref={input}
                                id="logo"
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                disabled={uploading}
                                onChange={choose}
                            />
                            <button
                                type="button"
                                disabled={uploading}
                                onClick={() => input.current?.click()}
                                aria-describedby="logo-hint"
                                className="focus-visible:ring-accent-blue inline-flex h-10 items-center self-start rounded-[9px] border border-[#2c2c36] bg-transparent px-3.5 text-sm font-medium text-[#f4f4f6] transition-[background-color,border-color] duration-200 ease-in-out outline-none hover:border-[#45454f] hover:bg-[#1c1c25] focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50"
                            >
                                {t('Upload logo')}
                            </button>
                            <span id="logo-hint" className="text-[13px] text-[#8b8b96]">
                                {t('PNG, JPG or WebP, up to 2 MB.')}
                            </span>
                        </>
                    )}
                </div>
            </div>
            <InputError message={error} />
        </div>
    );
}

/** The company as candidates see it, drawn from the form values as they are typed. */
function PreviewCard({ form, logoUrl, verified, t }: { form: CompanyFormValues; logoUrl: string | null; verified: boolean; t: TranslateFn }) {
    const preview = companyPreview(form);
    const words = companyWording(t);
    const meta = [preview.size ? sizeLabel(preview.size, t) : null, companyWebsiteHost(preview.website)].filter(Boolean);

    return (
        <section aria-labelledby="company-preview-title" className="flex flex-col gap-2.5">
            <h2 id="company-preview-title" className="font-mono text-xs font-medium tracking-[0.08em] text-[#8b8b96] uppercase">
                {words.preview}
            </h2>
            <div className="flex flex-col gap-3.5 rounded-2xl border border-[#2c2c36] bg-[#131319] p-[22px]">
                <div className="flex items-center gap-3">
                    {logoUrl ? (
                        <img src={logoUrl} alt="" className="bg-muted size-12 shrink-0 rounded-xl object-cover" />
                    ) : (
                        <span aria-hidden className={cn(markClass, 'size-12 rounded-xl text-base')}>
                            {companyInitials(preview.name)}
                        </span>
                    )}
                    <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-display text-[17px] font-semibold break-words">{preview.name ?? t('Company name')}</span>
                        {verified && (
                            <span className="text-success inline-flex items-center gap-1 text-xs">
                                <Check aria-hidden className="size-[11px]" strokeWidth={3} />
                                {t('Verified company')}
                            </span>
                        )}
                    </span>
                </div>
                {preview.description && (
                    <p className="line-clamp-3 text-sm leading-[1.6] whitespace-pre-line text-[#b4b4be]">{preview.description}</p>
                )}
                {meta.length > 0 && <span className="text-[13px] break-words text-[#8b8b96]">{meta.join(' · ')}</span>}
            </div>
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
            <div className="flex w-full max-w-[1180px] flex-1 flex-col gap-7 px-6 py-[50px] md:px-10">
                <header className="flex flex-col gap-2">
                    <h1 className="font-display text-4xl font-semibold tracking-[-0.025em]">{t('Company profile')}</h1>
                    <p className="text-base text-[#9a9aa6]">{t('Your company page and hiring identity.')}</p>
                </header>

                {company && company.verification_status !== 'verified' && (
                    <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                        {t(
                            'Your company is awaiting verification. You can create draft vacancies now; publishing unlocks once an administrator verifies the company.',
                        )}
                    </p>
                )}

                <div className="flex flex-wrap items-start gap-6">
                    <form onSubmit={submit} className="flex min-w-0 flex-[999_1_520px] flex-col gap-5" aria-busy={processing}>
                        <Section id="company-identity" title={words.identity}>
                            <LogoUpload company={company} name={data.name} t={t} />

                            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-4">
                                <Field htmlFor="name" label={t('Company name')} error={errors.name}>
                                    <Input
                                        id="name"
                                        required
                                        className={fieldClass}
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        aria-invalid={errors.name ? true : undefined}
                                    />
                                </Field>
                                <Field htmlFor="website" label={t('Website')} error={errors.website}>
                                    <Input
                                        id="website"
                                        className={fieldClass}
                                        value={data.website}
                                        onChange={(e) => setData('website', e.target.value)}
                                        placeholder="https://…"
                                        aria-invalid={errors.website ? true : undefined}
                                    />
                                </Field>
                                <Field htmlFor="size" label={t('Company size')} error={errors.size}>
                                    <SimpleSelect
                                        id="size"
                                        className={cn(fieldClass, 'hover:bg-field px-4')}
                                        value={data.size}
                                        onChange={(v) => setData('size', v)}
                                        placeholder="—"
                                        options={[
                                            { value: '', label: '—' },
                                            ...['1-10', '11-50', '51-200', '201-500', '500+'].map((size) => ({
                                                value: size,
                                                label: sizeLabel(size, t),
                                            })),
                                        ]}
                                    />
                                </Field>
                            </div>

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
                        </Section>

                        <Section id="company-contact" title={words.contact}>
                            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-4">
                                <Field htmlFor="mail" label={t('Contact email')} error={errors.mail}>
                                    <Input
                                        id="mail"
                                        type="email"
                                        className={fieldClass}
                                        value={data.mail}
                                        onChange={(e) => setData('mail', e.target.value)}
                                        aria-invalid={errors.mail ? true : undefined}
                                    />
                                </Field>
                                <Field htmlFor="tel" label={t('Phone')} error={errors.tel}>
                                    <Input
                                        id="tel"
                                        type="tel"
                                        className={fieldClass}
                                        value={data.tel}
                                        onChange={(e) => setData('tel', e.target.value)}
                                        placeholder="+373"
                                        aria-invalid={errors.tel ? true : undefined}
                                    />
                                </Field>
                            </div>
                        </Section>

                        <div className="flex items-center gap-4">
                            <Button type="submit" variant="cta" size="xl" disabled={processing}>
                                {company ? t('Save company') : t('Create company')}
                            </Button>
                            <Transition
                                show={recentlySuccessful}
                                enter="transition ease-in-out"
                                enterFrom="opacity-0"
                                leave="transition ease-in-out"
                                leaveTo="opacity-0"
                            >
                                <p className="text-success inline-flex items-center gap-1.5 text-sm">
                                    <Check aria-hidden className="size-3.5" strokeWidth={3} />
                                    {t('Saved')}
                                </p>
                            </Transition>
                        </div>
                    </form>

                    <aside className="flex flex-[1_1_320px] flex-col gap-4" aria-label={words.preview}>
                        {company && <VerificationTimeline company={company} t={t} />}
                        <PreviewCard form={data} logoUrl={company?.logo_url ?? null} verified={company?.verification_status === 'verified'} t={t} />
                    </aside>
                </div>
            </div>
        </AppLayout>
    );
}

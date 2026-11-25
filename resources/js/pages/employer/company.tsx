import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import SimpleSelect from '@/components/simple-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { verificationStatusLabel } from '@/lib/labels';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

interface CompanyData {
    id: number;
    name: string;
    description: string | null;
    size: string | null;
    website: string | null;
    mail: string | null;
    tel: string | null;
    verification_status: 'pending' | 'verified' | 'rejected';
}

export default function Company({ company }: { company: CompanyData | null }) {
    const { t } = useT();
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

    const textareaClass =
        'rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Company profile')} />
            <div className="max-w-2xl space-y-6 px-4 py-6">
                <div className="flex items-center justify-between">
                    <HeadingSmall title={t('Company profile')} description={t('Your company page and hiring identity')} />
                    {company && (
                        <Badge variant={company.verification_status === 'verified' ? 'default' : 'secondary'}>
                            {verificationStatusLabel(company.verification_status, t)}
                        </Badge>
                    )}
                </div>

                {company && company.verification_status !== 'verified' && (
                    <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                        {t(
                            'Your company is awaiting verification. You can create draft vacancies now; publishing unlocks once an administrator verifies the company.',
                        )}
                    </p>
                )}

                <form onSubmit={submit} className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="name">{t('Company name')}</Label>
                        <Input id="name" required value={data.name} onChange={(e) => setData('name', e.target.value)} />
                        <InputError message={errors.name} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description">{t('Description')}</Label>
                        <textarea
                            id="description"
                            rows={4}
                            className={textareaClass}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                        />
                        <InputError message={errors.description} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="size">{t('Company size')}</Label>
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
                            <InputError message={errors.size} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="website">{t('Website')}</Label>
                            <Input id="website" value={data.website} onChange={(e) => setData('website', e.target.value)} placeholder="https://…" />
                            <InputError message={errors.website} />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="mail">{t('Contact email')}</Label>
                            <Input id="mail" type="email" value={data.mail} onChange={(e) => setData('mail', e.target.value)} />
                            <InputError message={errors.mail} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="tel">{t('Phone')}</Label>
                            <Input id="tel" value={data.tel} onChange={(e) => setData('tel', e.target.value)} placeholder="+373 …" />
                            <InputError message={errors.tel} />
                        </div>
                    </div>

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
            </div>
        </AppLayout>
    );
}

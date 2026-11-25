import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type TranslateFn, useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

interface TemplateRow {
    id: number;
    type: 'invite' | 'request_info' | 'advance' | 'reject';
    subject: string | null;
    body: string;
    is_default: boolean;
}

/** Template type as interface text; the template subject and body stay as stored (FR-442). */
const typeLabel = (type: TemplateRow['type'], t: TranslateFn): string => {
    switch (type) {
        case 'invite':
            return t('Invite to interview');
        case 'request_info':
            return t('Request additional information');
        case 'advance':
            return t('Move to next stage');
        case 'reject':
            return t('Decline candidate');
    }
};

export default function Templates({ templates, hasCompany }: { templates: TemplateRow[]; hasCompany: boolean }) {
    const { t } = useT();
    const { data, setData, put, processing, errors, recentlySuccessful, clearErrors } = useForm({
        templates: templates.map((row) => ({ id: row.id, type: row.type, subject: row.subject ?? '', body: row.body })),
    });

    useResetErrorsOnLocaleChange({ clearErrors });

    const breadcrumbs: BreadcrumbItem[] = [{ title: t('Response templates'), href: '/employer/templates' }];

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        put('/employer/templates', { preserveScroll: true });
    };

    const textareaClass =
        'w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Response templates')} />
            <div className="max-w-2xl space-y-6 px-4 py-6">
                <HeadingSmall
                    title={t('Response templates')}
                    description={t('One-click messages sent to candidates — :vacancy and :company are replaced automatically', {
                        vacancy: '{vacancy}',
                        company: '{company}',
                    })}
                />

                {!hasCompany && (
                    <p className="rounded-md border p-4 text-sm">
                        <Link href="/employer/company" className="underline underline-offset-4">
                            {t('Create your company profile first.')}
                        </Link>
                    </p>
                )}

                <form onSubmit={submit} className="grid gap-8">
                    {data.templates.map((template, i) => (
                        <fieldset key={template.id} className="grid gap-3 rounded-xl border p-4">
                            <legend className="px-1 text-sm font-semibold">{typeLabel(template.type, t)}</legend>
                            <div className="grid gap-2">
                                <Label htmlFor={`subject-${template.id}`}>{t('Subject')}</Label>
                                <Input
                                    id={`subject-${template.id}`}
                                    value={template.subject}
                                    onChange={(e) => {
                                        const next = [...data.templates];
                                        next[i] = { ...next[i], subject: e.target.value };
                                        setData('templates', next);
                                    }}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor={`body-${template.id}`}>{t('Message')}</Label>
                                <textarea
                                    id={`body-${template.id}`}
                                    rows={6}
                                    className={textareaClass}
                                    value={template.body}
                                    onChange={(e) => {
                                        const next = [...data.templates];
                                        next[i] = { ...next[i], body: e.target.value };
                                        setData('templates', next);
                                    }}
                                />
                                <InputError message={(errors as Record<string, string>)[`templates.${i}.body`]} />
                            </div>
                        </fieldset>
                    ))}

                    {data.templates.length > 0 && (
                        <div className="flex items-center gap-4">
                            <Button type="submit" variant="cta" disabled={processing}>
                                {t('Save templates')}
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
                    )}
                </form>
            </div>
        </AppLayout>
    );
}

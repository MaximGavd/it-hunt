import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type TranslateFn, useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { companyInitials } from '@/lib/search-filters';
import { SAMPLE_VACANCY, templateOrder, templatePreview, templatesWording, type TemplateType } from '@/lib/templates';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, CalendarCheck, CircleHelp, CircleX, type LucideIcon } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface TemplateRow {
    id: number;
    type: TemplateType;
    subject: string | null;
    body: string;
    is_default: boolean;
}

const typeIcon: Record<TemplateType, LucideIcon> = {
    invite: CalendarCheck,
    advance: ArrowRight,
    request_info: CircleHelp,
    reject: CircleX,
};

const textareaClass =
    'border-input bg-field placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] duration-200 ease-in-out outline-none focus-visible:ring-[3px] aria-invalid:border-destructive';

/** Template type as interface text; the template subject and body stay as stored (FR-442). */
const typeLabel = (type: TemplateType, t: TranslateFn): string => {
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

/** The selected template as the candidate reads it: placeholders filled, drawn from the form values as they are typed. */
function CandidatePreview({
    template,
    companyName,
    t,
}: {
    template: { type: TemplateType; subject: string; body: string };
    companyName: string | null;
    t: TranslateFn;
}) {
    const company = companyName ?? t('Company name');
    const preview = templatePreview(template, { vacancy: SAMPLE_VACANCY, company });

    return (
        <section aria-labelledby="template-preview-title" className="bg-card text-card-foreground grid content-start gap-4 rounded-xl border p-5">
            <div className="flex items-center justify-between gap-3">
                <h2 id="template-preview-title" className="font-display text-lg font-semibold">
                    {templatesWording(t).preview}
                </h2>
                <Badge variant="secondary">{typeLabel(template.type, t)}</Badge>
            </div>
            <div className="flex gap-3">
                <div
                    aria-hidden
                    className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-semibold"
                >
                    {companyInitials(companyName)}
                </div>
                <p className="min-w-0 flex-1 self-center font-semibold break-words">{company}</p>
            </div>
            <div className="grid gap-3 border-t pt-4" data-testid="template-preview">
                {preview.subject !== '' && <p className="font-semibold break-words">{preview.subject}</p>}
                {preview.paragraphs.map((paragraph, index) => (
                    <p key={index} className="text-muted-foreground text-sm break-words whitespace-pre-line">
                        {paragraph}
                    </p>
                ))}
            </div>
        </section>
    );
}

export default function Templates({
    templates,
    hasCompany,
    companyName = null,
}: {
    templates: TemplateRow[];
    hasCompany: boolean;
    companyName?: string | null;
}) {
    const { t } = useT();
    const { data, setData, put, processing, errors, recentlySuccessful, clearErrors } = useForm({
        templates: templates.map((row) => ({ id: row.id, type: row.type, subject: row.subject ?? '', body: row.body })),
    });
    const order = templateOrder(data.templates);
    const [selectedId, setSelectedId] = useState<number | null>(order.length > 0 ? data.templates[order[0]].id : null);

    useResetErrorsOnLocaleChange({ clearErrors });

    const breadcrumbs: BreadcrumbItem[] = [{ title: t('Response templates'), href: '/employer/templates' }];

    const selectedIndex = data.templates.findIndex((row) => row.id === selectedId);
    const selected = selectedIndex === -1 ? null : data.templates[selectedIndex];
    const errorMap = errors as Record<string, string | undefined>;
    const hasError = (index: number) => Boolean(errorMap[`templates.${index}.subject`] || errorMap[`templates.${index}.body`]);

    const update = (field: 'subject' | 'body', value: string) => {
        const next = [...data.templates];
        next[selectedIndex] = { ...next[selectedIndex], [field]: value };
        setData('templates', next);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        put('/employer/templates', {
            preserveScroll: true,
            onError: (formErrors) => {
                // Show the first template that failed, so its error is on screen.
                const failed = order.find((index) => formErrors[`templates.${index}.subject`] || formErrors[`templates.${index}.body`]);
                if (failed !== undefined) setSelectedId(data.templates[failed].id);
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Response templates')} />
            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
                <header className="space-y-1">
                    <h1 className="font-display text-2xl font-semibold">{t('Response templates')}</h1>
                    <p className="text-text-secondary text-sm">
                        {t('One-click messages sent to candidates — :vacancy and :company are replaced automatically', {
                            vacancy: '{vacancy}',
                            company: '{company}',
                        })}
                    </p>
                </header>

                {!hasCompany && (
                    <p className="rounded-md border p-4 text-sm">
                        <Link href="/employer/company" className="underline underline-offset-4">
                            {t('Create your company profile first.')}
                        </Link>
                    </p>
                )}

                {selected && (
                    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start" aria-busy={processing}>
                        <nav aria-label={t('Response templates')} className="grid gap-1">
                            {order.map((index) => {
                                const template = data.templates[index];
                                const Icon = typeIcon[template.type];
                                const active = template.id === selected.id;

                                return (
                                    <button
                                        key={template.id}
                                        type="button"
                                        aria-current={active ? 'true' : undefined}
                                        onClick={() => setSelectedId(template.id)}
                                        className={cn(
                                            'focus-visible:ring-ring/50 flex w-full cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]',
                                            active
                                                ? 'bg-card border-brand text-foreground'
                                                : 'text-text-secondary hover:text-foreground hover:border-foreground/40 border-transparent',
                                            hasError(index) && 'border-destructive',
                                        )}
                                    >
                                        <Icon aria-hidden className={cn('size-4 shrink-0', active && 'text-brand')} />
                                        <span className="min-w-0 flex-1 break-words">{typeLabel(template.type, t)}</span>
                                    </button>
                                );
                            })}
                        </nav>

                        <div className="grid min-w-0 gap-6 xl:grid-cols-2 xl:items-start">
                            <section
                                aria-labelledby="template-editor-title"
                                className="bg-card text-card-foreground grid content-start gap-4 rounded-xl border p-5"
                            >
                                <h2 id="template-editor-title" className="font-display text-lg font-semibold">
                                    {typeLabel(selected.type, t)}
                                </h2>
                                <div className="grid gap-2">
                                    <Label htmlFor={`subject-${selected.id}`}>{t('Subject')}</Label>
                                    <Input
                                        id={`subject-${selected.id}`}
                                        value={selected.subject}
                                        onChange={(e) => update('subject', e.target.value)}
                                        aria-invalid={errorMap[`templates.${selectedIndex}.subject`] ? true : undefined}
                                    />
                                    <InputError message={errorMap[`templates.${selectedIndex}.subject`]} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor={`body-${selected.id}`}>{t('Message')}</Label>
                                    <textarea
                                        id={`body-${selected.id}`}
                                        rows={10}
                                        className={textareaClass}
                                        value={selected.body}
                                        onChange={(e) => update('body', e.target.value)}
                                        aria-invalid={errorMap[`templates.${selectedIndex}.body`] ? true : undefined}
                                    />
                                    <InputError message={errorMap[`templates.${selectedIndex}.body`]} />
                                </div>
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
                            </section>

                            <CandidatePreview template={selected} companyName={companyName} t={t} />
                        </div>
                    </form>
                )}
            </div>
        </AppLayout>
    );
}

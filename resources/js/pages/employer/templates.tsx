import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type TranslateFn, useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { companyInitials } from '@/lib/search-filters';
import { SAMPLE_VACANCY, templateOrder, templatePreview, templatesWording, templateTag, templateTone, type TemplateType } from '@/lib/templates';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Calendar, CircleHelp, type LucideIcon, X } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface TemplateRow {
    id: number;
    type: TemplateType;
    subject: string | null;
    body: string;
    is_default: boolean;
}

const typeIcon: Record<TemplateType, LucideIcon> = {
    invite: Calendar,
    advance: ArrowRight,
    request_info: CircleHelp,
    reject: X,
};

/** The board's 48 px field: dark well, 10 px radius, blue focus ring. */
const fieldClass =
    'h-12 w-full rounded-[10px] border-[#262630] bg-field px-4 text-[15px] shadow-none hover:border-[#3a3a46] md:text-[15px] focus-visible:border-[#262630] focus-visible:ring-2 focus-visible:ring-accent-blue';
const textareaClass =
    'placeholder:text-muted-foreground focus-visible:ring-accent-blue aria-invalid:border-destructive bg-field block w-full resize-y rounded-[10px] border border-[#262630] px-4 py-3.5 text-[15px] leading-[1.65] transition-[border-color] duration-200 ease-in-out outline-none hover:border-[#3a3a46] focus-visible:ring-2';
const labelClass = 'text-sm font-medium text-[#c9c9d1]';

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
    const tone = templateTone(template.type);

    return (
        <section aria-labelledby="template-preview-title" className="flex flex-col gap-2.5">
            <h2 id="template-preview-title" className="font-mono text-xs font-medium tracking-[0.08em] text-[#8b8b96] uppercase">
                {templatesWording(t).preview}
            </h2>
            <article className="bg-field flex flex-col gap-2.5 rounded-2xl border border-dashed border-[#2c2c36] p-5">
                <div className="flex items-center gap-2.5">
                    <div
                        aria-hidden
                        className="font-display flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#1f2a44] text-xs font-semibold text-[#8db5ff]"
                    >
                        {companyInitials(companyName)}
                    </div>
                    <p className="min-w-0 flex-1 text-sm font-medium break-words">{company}</p>
                    <span
                        className="inline-flex h-[22px] items-center rounded-md px-2 text-[11px] font-semibold"
                        style={{ background: tone.background, color: tone.color }}
                    >
                        {templateTag(template.type, t)}
                    </span>
                </div>
                <div className="flex flex-col gap-2.5" data-testid="template-preview">
                    {preview.subject !== '' && <p className="text-[15px] font-semibold break-words">{preview.subject}</p>}
                    {preview.paragraphs.length > 0 && (
                        <p className="text-sm leading-[1.65] break-words whitespace-pre-line text-[#c9c9d1]">{preview.paragraphs.join('\n\n')}</p>
                    )}
                </div>
            </article>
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
            <div className="flex w-full max-w-[1180px] flex-1 flex-col gap-7 px-6 py-[50px] md:px-10">
                <form onSubmit={submit} className="contents" aria-busy={processing}>
                    <header className="flex flex-wrap items-end justify-between gap-4">
                        <div className="flex flex-col gap-2">
                            <h1 className="font-display text-4xl font-semibold tracking-[-0.025em]">{t('Response templates')}</h1>
                            <p className="text-base text-[#9a9aa6]">{templatesWording(t).subtitle}</p>
                        </div>
                        {selected && (
                            <div className="flex items-center gap-3.5">
                                <Transition
                                    show={recentlySuccessful}
                                    enter="transition ease-in-out"
                                    enterFrom="opacity-0"
                                    leave="transition ease-in-out"
                                    leaveTo="opacity-0"
                                >
                                    <p className="text-success text-sm">{t('Saved')}</p>
                                </Transition>
                                <Button type="submit" variant="cta" className="h-12 rounded-[10px] px-[22px] text-base" disabled={processing}>
                                    {t('Save templates')}
                                </Button>
                            </div>
                        )}
                    </header>

                    {!hasCompany && (
                        <p className="rounded-md border p-4 text-sm">
                            <Link href="/employer/company" className="underline underline-offset-4">
                                {t('Create your company profile first.')}
                            </Link>
                        </p>
                    )}

                    {selected && (
                        <div className="flex flex-wrap items-start gap-6">
                            <nav aria-label={t('Response templates')} className="flex flex-[1_1_260px] flex-col gap-2">
                                {order.map((index) => {
                                    const template = data.templates[index];
                                    const Icon = typeIcon[template.type];
                                    const tone = templateTone(template.type);
                                    const active = template.id === selected.id;

                                    return (
                                        <button
                                            key={template.id}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => setSelectedId(template.id)}
                                            className={cn(
                                                'focus-visible:ring-accent-blue flex w-full cursor-pointer items-center gap-3.5 rounded-[14px] border p-4 text-left transition-[border-color,background-color] duration-200 ease-in-out outline-none hover:border-[#4a4a57] focus-visible:ring-2',
                                                active ? 'border-brand bg-[#17171f]' : 'border-[#23232c] bg-[#131319]',
                                                hasError(index) && 'border-destructive',
                                            )}
                                        >
                                            <span
                                                aria-hidden
                                                className="flex size-9 shrink-0 items-center justify-center rounded-[9px]"
                                                style={{ background: tone.background, color: tone.color }}
                                            >
                                                <Icon className="size-[18px]" />
                                            </span>
                                            <span className="min-w-0 flex-1 text-[15px] font-medium break-words">{typeLabel(template.type, t)}</span>
                                        </button>
                                    );
                                })}
                            </nav>

                            <div className="flex min-w-0 flex-[3_1_480px] flex-col gap-5">
                                <section
                                    aria-labelledby="template-editor-title"
                                    className="text-card-foreground flex flex-col gap-[18px] rounded-[18px] border border-[#23232c] bg-[#131319] p-7"
                                >
                                    <h2 id="template-editor-title" className="font-display text-xl font-semibold">
                                        {typeLabel(selected.type, t)}
                                    </h2>
                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor={`subject-${selected.id}`} className={labelClass}>
                                            {t('Subject')}
                                        </Label>
                                        <Input
                                            id={`subject-${selected.id}`}
                                            className={fieldClass}
                                            value={selected.subject}
                                            onChange={(e) => update('subject', e.target.value)}
                                            aria-invalid={errorMap[`templates.${selectedIndex}.subject`] ? true : undefined}
                                        />
                                        <InputError message={errorMap[`templates.${selectedIndex}.subject`]} />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor={`body-${selected.id}`} className={labelClass}>
                                            {t('Message')}
                                        </Label>
                                        <textarea
                                            id={`body-${selected.id}`}
                                            rows={7}
                                            className={textareaClass}
                                            value={selected.body}
                                            onChange={(e) => update('body', e.target.value)}
                                            aria-invalid={errorMap[`templates.${selectedIndex}.body`] ? true : undefined}
                                        />
                                        <InputError message={errorMap[`templates.${selectedIndex}.body`]} />
                                    </div>
                                </section>

                                <CandidatePreview template={selected} companyName={companyName} t={t} />
                            </div>
                        </div>
                    )}
                </form>
            </div>
        </AppLayout>
    );
}

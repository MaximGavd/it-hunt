import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Response templates', href: '/employer/templates' }];

interface TemplateRow {
    id: number;
    type: 'invite' | 'request_info' | 'advance' | 'reject';
    subject: string | null;
    body: string;
    is_default: boolean;
}

const typeLabels: Record<TemplateRow['type'], string> = {
    invite: 'Invite to interview',
    request_info: 'Request additional information',
    advance: 'Move to next stage',
    reject: 'Decline candidate',
};

export default function Templates({ templates, hasCompany }: { templates: TemplateRow[]; hasCompany: boolean }) {
    const { data, setData, put, processing, errors, recentlySuccessful } = useForm({
        templates: templates.map((t) => ({ id: t.id, type: t.type, subject: t.subject ?? '', body: t.body })),
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        put('/employer/templates', { preserveScroll: true });
    };

    const textareaClass =
        'w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Response templates" />
            <div className="max-w-2xl space-y-6 px-4 py-6">
                <HeadingSmall
                    title="Response templates"
                    description="One-click messages sent to candidates — {vacancy} and {company} are replaced automatically"
                />

                {!hasCompany && (
                    <p className="rounded-md border p-4 text-sm">
                        Create your <Link href="/employer/company" className="underline underline-offset-4">company profile</Link> first.
                    </p>
                )}

                <form onSubmit={submit} className="grid gap-8">
                    {data.templates.map((t, i) => (
                        <fieldset key={t.id} className="grid gap-3 rounded-xl border p-4">
                            <legend className="px-1 text-sm font-semibold">{typeLabels[t.type as TemplateRow['type']]}</legend>
                            <div className="grid gap-2">
                                <Label htmlFor={`subject-${t.id}`}>Subject</Label>
                                <Input
                                    id={`subject-${t.id}`}
                                    value={t.subject}
                                    onChange={(e) => {
                                        const next = [...data.templates];
                                        next[i] = { ...next[i], subject: e.target.value };
                                        setData('templates', next);
                                    }}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor={`body-${t.id}`}>Message</Label>
                                <textarea
                                    id={`body-${t.id}`}
                                    rows={6}
                                    className={textareaClass}
                                    value={t.body}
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
                                Save templates
                            </Button>
                            <Transition
                                show={recentlySuccessful}
                                enter="transition ease-in-out"
                                enterFrom="opacity-0"
                                leave="transition ease-in-out"
                                leaveTo="opacity-0"
                            >
                                <p className="text-sm text-neutral-600">Saved</p>
                            </Transition>
                        </div>
                    )}
                </form>
            </div>
        </AppLayout>
    );
}

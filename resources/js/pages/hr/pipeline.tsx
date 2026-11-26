import HeadingSmall from '@/components/heading-small';
import StatTile from '@/components/stat-tile';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { useFormat, useT, type Formatter } from '@/lib/i18n';
import { categoryColor, matchCategoryLabel, matchFactorLabel, stageLabel, vacancyStatusLabel, vacancyTagLabel } from '@/lib/labels';
import { categoryChips, funnelTiles, pipelineParams, toggleCategory } from '@/lib/pipeline';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

interface Note {
    id: number;
    body: string;
    author: string | null;
    at: string | null;
}

interface Applicant {
    application_id: number;
    name: string | null;
    email: string | null;
    headline: string | null;
    seniority: string | null;
    years_experience: number | null;
    technologies: string[];
    ai_match_score: number | null;
    ai_category: string | null;
    ai_factors: Record<string, number> | null;
    is_ai_scored: boolean;
    stage: string;
    cover_note: string | null;
    applied_at: string | null;
    is_guest: boolean;
    notes: Note[];
}

interface Props {
    vacancy: { id: number; slug: string; title: string; status: string };
    applicants: Applicant[];
    meta: { total: number; page: number; grouped: Record<string, number> };
    analytics: { views: number; applications: number; funnel: Record<string, number> };
    filters: { category: string[]; stage: string[]; sort: string };
}

const categoryStyle: Record<string, string> = {
    excellent: 'bg-green-600 text-white',
    strong: 'bg-green-500 text-white',
    good: 'bg-lime-500 text-white',
    potential: 'bg-amber-500 text-white',
    weak: 'bg-orange-500 text-white',
    not_suitable: 'bg-neutral-400 text-white',
};

const percent = (format: Formatter, value: number): string => format.number(value, { style: 'percent', maximumFractionDigits: 0 });

function ScoreBadge({ score, category, isAi }: { score: number | null; category: string | null; isAi: boolean }) {
    const { t } = useT();
    const format = useFormat();

    if (score === null) {
        return <Badge variant="outline">{t('Pending')}</Badge>;
    }

    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${categoryStyle[category ?? ''] ?? 'bg-neutral-400 text-white'}`}
            title={isAi ? t('AI match score') : t('Deterministic match score (AI unavailable)')}
        >
            {percent(format, score / 100)} {matchCategoryLabel(category, t)}
            {!isAi && <span aria-hidden>{t('·kw')}</span>}
        </span>
    );
}

function NotesDialog({ applicant }: { applicant: Applicant }) {
    const { t } = useT();
    const format = useFormat();
    const { data, setData, post, processing, reset } = useForm({ body: '' });
    const [open, setOpen] = useState(false);

    const submit = () => {
        post(`/applications/${applicant.application_id}/notes`, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm">
                    {t('Notes (:count)', { count: format.number(applicant.notes.length) })}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>{t('Internal notes — :name', { name: applicant.name ?? '' })}</DialogTitle>
                <DialogDescription>{t('Visible to your hiring team only.')}</DialogDescription>
                <ul className="grid max-h-60 gap-2 overflow-y-auto">
                    {applicant.notes.map((n) => (
                        <li key={n.id} className="rounded-md border p-2 text-sm">
                            <p>{n.body}</p>
                            <p className="text-muted-foreground mt-1 text-xs">
                                {n.author} ·{' '}
                                {n.at ? format.date(`${n.at.replace(' ', 'T')}Z`, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) : ''}
                            </p>
                        </li>
                    ))}
                    {applicant.notes.length === 0 && <li className="text-muted-foreground text-sm">{t('No notes yet.')}</li>}
                </ul>
                <textarea
                    rows={3}
                    className="border-input bg-background focus-visible:ring-ring/50 w-full rounded-md border px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                    placeholder={t('Add a note…')}
                    value={data.body}
                    onChange={(e) => setData('body', e.target.value)}
                />
                <DialogFooter>
                    <Button onClick={submit} disabled={processing || data.body.trim() === ''}>
                        {t('Add note')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function Pipeline({ vacancy, applicants, meta, analytics, filters }: Props) {
    const { t } = useT();
    const format = useFormat();

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('Vacancies'), href: '/employer/vacancies' },
        { title: vacancy.title, href: `/employer/vacancies/${vacancy.id}/pipeline` },
    ];

    const act = (applicationId: number, action: 'invite' | 'request_info' | 'advance' | 'reject') => {
        router.post(`/applications/${applicationId}/action`, { action }, { preserveScroll: true });
    };

    const selectedCategories = filters.category ?? [];

    const applyCategories = (next: string[]) => {
        router.get(`/employer/vacancies/${vacancy.id}/pipeline`, pipelineParams(next, filters.sort), {
            preserveScroll: true,
            preserveState: true,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Pipeline — :title', { title: vacancy.title })} />
            <div className="space-y-6 px-4 py-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <HeadingSmall
                            title={vacancy.title}
                            description={t(':count applicants · sorted by match score', { count: format.number(meta.total) })}
                        />
                        <Badge variant={vacancy.status === 'published' ? 'default' : vacancy.status === 'closed' ? 'destructive' : 'secondary'}>
                            {vacancyStatusLabel(vacancy.status, t)}
                        </Badge>
                    </div>
                    <Button asChild variant="outline" size="sm">
                        <Link href={`/jobs/${vacancy.slug}`}>{t('View public page')}</Link>
                    </Button>
                </div>

                {/* Analytics (FR-029): views and applications, then the six-column funnel */}
                <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <StatTile label={t('Views')} value={format.number(analytics.views)} />
                        <StatTile label={t('Applications')} value={format.number(analytics.applications)} />
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                        {funnelTiles(analytics.funnel).map(({ stage, count }) => (
                            <StatTile key={stage} label={stageLabel(stage, t)} value={format.number(count)} />
                        ))}
                    </div>
                </div>

                {/* Category filter (FR-024) */}
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('Filter by AI category')}>
                    <span className="text-text-secondary text-sm">{t('Filter:')}</span>
                    {categoryChips(meta.grouped, selectedCategories).map(({ category, count, active }) => (
                        <button
                            key={category}
                            type="button"
                            aria-pressed={active}
                            onClick={() => applyCategories(toggleCategory(selectedCategories, category))}
                            className={`focus-visible:ring-ring/50 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px] ${
                                active ? 'bg-primary text-primary-foreground border-transparent' : 'bg-card hover:bg-accent'
                            }`}
                        >
                            <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: categoryColor(category) }} />
                            {matchCategoryLabel(category, t)}
                            <span className="num text-xs opacity-80">{format.number(count)}</span>
                        </button>
                    ))}
                    {selectedCategories.length > 0 && (
                        <Button variant="ghost" size="sm" onClick={() => router.get(`/employer/vacancies/${vacancy.id}/pipeline`)}>
                            {t('Clear')}
                        </Button>
                    )}
                </div>

                {/* Applicant list */}
                {applicants.length === 0 && (
                    <div className="rounded-xl border p-8 text-center">
                        <p className="font-medium">{t('No applicants match the current filters.')}</p>
                    </div>
                )}

                <ul className="grid gap-3">
                    {applicants.map((a) => (
                        <li key={a.application_id} className="rounded-xl border p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p className="font-medium">
                                        {a.name} {a.is_guest && <Badge variant="outline">{t('guest')}</Badge>}
                                    </p>
                                    <p className="text-muted-foreground text-sm">
                                        {a.headline ?? a.email}
                                        {a.seniority ? ` · ${vacancyTagLabel(a.seniority, t)}` : ''}
                                        {a.years_experience != null ? ` · ${t(':count yrs', { count: format.number(a.years_experience) })}` : ''}
                                        {a.applied_at
                                            ? ` · ${t('applied :date', { date: format.date(a.applied_at, { dateStyle: 'medium', timeZone: 'UTC' }) })}`
                                            : ''}
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        <Badge variant="secondary">{stageLabel(a.stage, t)}</Badge>
                                        {a.technologies.slice(0, 5).map((t) => (
                                            <Badge key={t} variant="outline">
                                                {t}
                                            </Badge>
                                        ))}
                                    </div>
                                    {a.cover_note && <p className="text-muted-foreground mt-2 text-sm italic">“{a.cover_note}”</p>}
                                </div>

                                <div className="flex flex-col items-end gap-2">
                                    <ScoreBadge score={a.ai_match_score} category={a.ai_category} isAi={a.is_ai_scored} />
                                    {a.ai_factors && (
                                        <p className="text-muted-foreground text-xs">
                                            {Object.entries(a.ai_factors)
                                                .map(
                                                    ([k, v]) => `${matchFactorLabel(k, t)} ${percent(format, Math.round((v as number) * 100) / 100)}`,
                                                )
                                                .join(' · ')}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* One-click actions (FR-025/FR-026) */}
                            {a.stage !== 'rejected' && a.stage !== 'hired' && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <Button size="sm" variant="secondary" onClick={() => act(a.application_id, 'invite')}>
                                        {t('Invite to interview')}
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => act(a.application_id, 'advance')}>
                                        {t('Advance')}
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => act(a.application_id, 'request_info')}>
                                        {t('Request info')}
                                    </Button>
                                    <Button size="sm" variant="destructive" onClick={() => act(a.application_id, 'reject')}>
                                        {t('Decline')}
                                    </Button>
                                    <NotesDialog applicant={a} />
                                </div>
                            )}
                            {(a.stage === 'rejected' || a.stage === 'hired') && (
                                <div className="mt-3">
                                    <NotesDialog applicant={a} />
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </AppLayout>
    );
}

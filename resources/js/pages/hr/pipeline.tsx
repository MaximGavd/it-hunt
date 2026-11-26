import FactorBars from '@/components/factor-bars';
import HeadingSmall from '@/components/heading-small';
import MatchBadge from '@/components/match-badge';
import MatchRing from '@/components/match-ring';
import StatTile from '@/components/stat-tile';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { initials } from '@/lib/applications';
import { relativeTime } from '@/lib/dashboard';
import { useFormat, useT } from '@/lib/i18n';
import { categoryColor, matchCategoryLabel, stageLabel, vacancyStatusLabel, vacancyTagLabel } from '@/lib/labels';
import { canAct, categoryChips, funnelTiles, pipelineParams, reasonText, selectedApplicant, toggleCategory } from '@/lib/pipeline';
import { cn } from '@/lib/utils';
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
    reason: string;
    reason_parts?: { strong: string[]; gap: string | null };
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

type StageAction = 'invite' | 'request_info' | 'advance' | 'reject';

function ApplicantRow({ applicant, selected, onSelect }: { applicant: Applicant; selected: boolean; onSelect: () => void }) {
    const { t, locale } = useT();
    const when = applicant.applied_at ? relativeTime(applicant.applied_at, new Date(), locale) : '';

    return (
        <li>
            <button
                type="button"
                aria-pressed={selected}
                onClick={onSelect}
                className={cn(
                    'focus-visible:ring-ring/50 flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]',
                    selected ? 'border-primary bg-accent' : 'bg-card hover:bg-accent',
                )}
            >
                <span
                    aria-hidden="true"
                    className="bg-muted text-foreground flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                >
                    {initials(applicant.name)}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-medium">{applicant.name}</span>
                        {applicant.is_guest && <Badge variant="outline">{t('guest')}</Badge>}
                    </span>
                    <span className="text-text-secondary block truncate text-sm">{applicant.headline ?? applicant.email}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{stageLabel(applicant.stage, t)}</Badge>
                        {when && <span className="text-text-secondary text-xs">{when}</span>}
                    </span>
                </span>
                {applicant.ai_match_score === null ? (
                    <Badge variant="outline">{t('Pending')}</Badge>
                ) : (
                    <MatchRing score={applicant.ai_match_score} category={applicant.ai_category} aiScored={applicant.is_ai_scored} />
                )}
            </button>
        </li>
    );
}

function Notes({ applicant }: { applicant: Applicant }) {
    const { t } = useT();
    const format = useFormat();
    const { data, setData, post, processing, reset } = useForm({ body: '' });

    const submit = () => {
        post(`/applications/${applicant.application_id}/notes`, {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <section aria-labelledby="pipeline-notes" className="space-y-2">
            <h3 id="pipeline-notes" className="text-sm font-semibold">
                {t('Notes (:count)', { count: format.number(applicant.notes.length) })}
            </h3>
            <p className="text-text-secondary text-xs">{t('Visible to your hiring team only.')}</p>
            <ul className="grid max-h-60 gap-2 overflow-y-auto">
                {applicant.notes.map((n) => (
                    <li key={n.id} className="rounded-md border p-2 text-sm">
                        <p>{n.body}</p>
                        <p className="text-text-secondary mt-1 text-xs">
                            {n.author} ·{' '}
                            {n.at ? format.date(`${n.at.replace(' ', 'T')}Z`, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) : ''}
                        </p>
                    </li>
                ))}
                {applicant.notes.length === 0 && <li className="text-text-secondary text-sm">{t('No notes yet.')}</li>}
            </ul>
            <textarea
                rows={3}
                aria-label={t('Add a note…')}
                className="border-input bg-background focus-visible:ring-ring/50 w-full rounded-md border px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                placeholder={t('Add a note…')}
                value={data.body}
                onChange={(e) => setData('body', e.target.value)}
            />
            <Button size="sm" onClick={submit} disabled={processing || data.body.trim() === ''}>
                {t('Add note')}
            </Button>
        </section>
    );
}

function ApplicantDetail({ applicant, onAct }: { applicant: Applicant; onAct: (applicationId: number, action: StageAction) => void }) {
    const { t } = useT();
    const format = useFormat();
    const hasScore = applicant.ai_match_score !== null;
    const reason = reasonText(applicant, t);
    const meta = [
        applicant.seniority ? vacancyTagLabel(applicant.seniority, t) : null,
        applicant.years_experience != null ? t(':count yrs', { count: format.number(applicant.years_experience) }) : null,
        applicant.applied_at ? t('applied :date', { date: format.date(applicant.applied_at, { dateStyle: 'medium', timeZone: 'UTC' }) }) : null,
    ].filter(Boolean);

    return (
        <section aria-labelledby="pipeline-applicant" className="bg-card space-y-5 rounded-xl border p-5">
            <header className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 id="pipeline-applicant" className="text-lg font-semibold">
                        {applicant.name}
                    </h2>
                    {applicant.is_guest && <Badge variant="outline">{t('guest')}</Badge>}
                    <Badge variant="secondary">{stageLabel(applicant.stage, t)}</Badge>
                </div>
                <p className="text-text-secondary text-sm">{applicant.headline ?? applicant.email}</p>
                {meta.length > 0 && <p className="text-text-secondary text-xs">{meta.join(' · ')}</p>}
            </header>

            {/* Score block: ring, category (AI) or the keyword label, then the reason */}
            <div className="flex items-start gap-4">
                {hasScore ? (
                    <MatchRing score={applicant.ai_match_score} category={applicant.ai_category} aiScored={applicant.is_ai_scored} size={64} />
                ) : (
                    <Badge variant="outline">{t('Pending')}</Badge>
                )}
                <div className="min-w-0 space-y-1">
                    {hasScore &&
                        (applicant.is_ai_scored ? (
                            <MatchBadge category={applicant.ai_category} />
                        ) : (
                            <span className="text-text-secondary text-xs font-medium">
                                {format.number((applicant.ai_match_score ?? 0) / 100, { style: 'percent', maximumFractionDigits: 0 })}{' '}
                                <span aria-hidden="true">{t('·kw')}</span> {t('Deterministic match score (AI unavailable)')}
                            </span>
                        ))}
                    {reason && <p className="text-sm">{reason}</p>}
                </div>
            </div>

            {applicant.ai_factors && <FactorBars factors={applicant.ai_factors} />}

            {applicant.technologies.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {applicant.technologies.slice(0, 8).map((tech) => (
                        <Badge key={tech} variant="outline">
                            {tech}
                        </Badge>
                    ))}
                </div>
            )}

            {applicant.cover_note && (
                <blockquote className="border-border text-text-secondary border-l-2 pl-3 text-sm italic">“{applicant.cover_note}”</blockquote>
            )}

            {/* One-click actions (FR-025/FR-026) */}
            {canAct(applicant.stage) && (
                <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => onAct(applicant.application_id, 'invite')}>
                        {t('Invite to interview')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => onAct(applicant.application_id, 'advance')}>
                        {t('Advance')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => onAct(applicant.application_id, 'request_info')}>
                        {t('Request info')}
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => onAct(applicant.application_id, 'reject')}>
                        {t('Decline')}
                    </Button>
                </div>
            )}

            <Notes key={applicant.application_id} applicant={applicant} />
        </section>
    );
}

export default function Pipeline({ vacancy, applicants, meta, analytics, filters }: Props) {
    const { t } = useT();
    const format = useFormat();
    const [selectedId, setSelectedId] = useState<number | null>(null);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('Vacancies'), href: '/employer/vacancies' },
        { title: vacancy.title, href: `/employer/vacancies/${vacancy.id}/pipeline` },
    ];

    const act = (applicationId: number, action: StageAction) => {
        router.post(`/applications/${applicationId}/action`, { action }, { preserveScroll: true });
    };

    const selectedCategories = filters.category ?? [];
    const selected = selectedApplicant(applicants, selectedId);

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

                {/* Master-detail: applicant list and the selected applicant */}
                {selected === null ? (
                    <div className="rounded-xl border p-8 text-center">
                        <p className="font-medium">{t('No applicants match the current filters.')}</p>
                    </div>
                ) : (
                    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                        <ul className="grid gap-2">
                            {applicants.map((a) => (
                                <ApplicantRow
                                    key={a.application_id}
                                    applicant={a}
                                    selected={a.application_id === selected.application_id}
                                    onSelect={() => setSelectedId(a.application_id)}
                                />
                            ))}
                        </ul>
                        <ApplicantDetail applicant={selected} onAct={act} />
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

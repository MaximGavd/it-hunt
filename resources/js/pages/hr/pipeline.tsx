import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import AppLayout from '@/layouts/app-layout';
import { initials } from '@/lib/applications';
import { relativeTime } from '@/lib/dashboard';
import { useFormat, useT } from '@/lib/i18n';
import { categoryColor, factorColor, matchCategoryLabel, matchFactorLabel, stageLabel, vacancyStatusLabel } from '@/lib/labels';
import {
    applicantTone,
    canAct,
    categoryChips,
    funnelBarHeight,
    funnelColor,
    funnelTiles,
    pipelineParams,
    reasonText,
    selectedApplicant,
    toggleCategory,
} from '@/lib/pipeline';
import { cn } from '@/lib/utils';
import { vacancyStatusTone } from '@/lib/vacancies-board';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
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

const ghostButton =
    'h-11 flex-[1_1_140px] rounded-[9px] border border-[#2c2c36] bg-transparent px-4 text-sm font-medium text-foreground shadow-none hover:border-[#45454f] hover:bg-[#1c1c25] hover:text-foreground';

/** Soft tint of a match colour, the board's 12% chip background. */
const tint = (color: string) => `color-mix(in srgb, ${color} 12%, transparent)`;

function Avatar({ name, className }: { name: string | null; className: string }) {
    const tone = applicantTone(name);

    return (
        <span
            aria-hidden="true"
            className={cn('flex shrink-0 items-center justify-center font-semibold', className)}
            style={{ backgroundColor: tone.background, color: tone.color }}
        >
            {initials(name)}
        </span>
    );
}

/** The score chip of a row: percent and category for an AI score, percent and `kw` for the keyword fallback. */
function ScoreChip({ applicant }: { applicant: Applicant }) {
    const { t } = useT();
    const score = applicant.ai_match_score;
    const chip = 'inline-flex h-7 min-w-[108px] items-center justify-center gap-1.5 rounded-[7px] px-2.5 text-xs font-semibold';

    if (score === null) {
        return <span className={cn(chip, 'bg-[#22222b] text-[#c9c9d1]')}>{t('Pending')}</span>;
    }

    const color = applicant.is_ai_scored ? categoryColor(applicant.ai_category) : '#c9c9d1';

    return (
        <span className={chip} style={{ backgroundColor: applicant.is_ai_scored ? tint(color) : '#22222b', color }}>
            <span className="font-mono">{Math.round(score)}%</span>
            {applicant.is_ai_scored ? (
                matchCategoryLabel(applicant.ai_category, t)
            ) : (
                <>
                    {/* The shared keyword marker (`·kw`); the board draws it without the leading dot. */}
                    <span aria-hidden="true">{t('·kw').replace(/^·/, '')}</span>
                    <span className="sr-only">{t('Deterministic match score (AI unavailable)')}</span>
                </>
            )}
        </span>
    );
}

function ApplicantRow({ applicant, selected, onSelect }: { applicant: Applicant; selected: boolean; onSelect: () => void }) {
    const { t, locale } = useT();
    const when = applicant.applied_at ? relativeTime(applicant.applied_at, new Date(), locale) : '';
    const line = [applicant.headline ?? applicant.email, when].filter(Boolean).join(' · ');

    return (
        <li>
            <button
                type="button"
                aria-pressed={selected}
                onClick={onSelect}
                className={cn(
                    'text-foreground flex w-full cursor-pointer items-center gap-3.5 rounded-[14px] border px-4 py-3.5 text-left transition-colors duration-200 ease-in-out hover:border-[#4a4a57]',
                    selected ? 'border-[#fb3d46] bg-[#17171f]' : 'border-[#23232c] bg-[#131319]',
                )}
            >
                <Avatar name={applicant.name} className="size-10 rounded-[10px] text-[13px]" />
                <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <span className="flex items-center gap-2 text-[15px] font-medium">
                        <span className="truncate">{applicant.name}</span>
                        {applicant.is_guest && (
                            <span className="shrink-0 rounded-[5px] border border-[#34343f] px-1.5 py-px text-[11px] font-medium text-[#9a9aa6]">
                                {t('guest')}
                            </span>
                        )}
                    </span>
                    <span className="truncate text-[13px] text-[#9a9aa6]">{line}</span>
                </span>
                <span className="inline-flex h-6 shrink-0 items-center rounded-md bg-[#1f1f28] px-2 text-xs text-[#c9c9d1]">
                    {stageLabel(applicant.stage, t)}
                </span>
                <ScoreChip applicant={applicant} />
            </button>
        </li>
    );
}

function ScoreBlock({ applicant }: { applicant: Applicant }) {
    const { t } = useT();
    const format = useFormat();
    const score = applicant.ai_match_score;
    const reason = reasonText(applicant, t);

    if (score === null) {
        return (
            <div className="flex items-center gap-4 rounded-[14px] border border-[#1f1f28] bg-[#0f0f14] p-4">
                <span className="text-sm text-[#9a9aa6]">{t('Pending')}</span>
            </div>
        );
    }

    const ai = applicant.is_ai_scored;
    const color = ai ? categoryColor(applicant.ai_category) : '#8b8b96';
    const kind = ai ? t('AI match score') : t('Deterministic match score (AI unavailable)');
    const category = ai ? matchCategoryLabel(applicant.ai_category, t) : t('Keyword match');
    const value = Math.min(100, Math.max(0, score));

    return (
        <div className="flex items-center gap-4 rounded-[14px] border border-[#1f1f28] bg-[#0f0f14] p-4">
            <div
                role="img"
                aria-label={`${kind}: ${ai ? `${category} ` : ''}${Math.round(value)}%`}
                className="flex size-[72px] shrink-0 items-center justify-center rounded-full"
                style={{ background: `conic-gradient(${color} 0 ${value}%, #262630 0)` }}
            >
                <span
                    aria-hidden="true"
                    className="flex size-[60px] items-center justify-center rounded-full bg-[#0f0f14] font-mono text-[19px] font-semibold"
                >
                    {format.number(Math.round(value))}
                </span>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
                <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#9a9aa6] uppercase">{kind}</span>
                <span className="font-display text-lg font-semibold" style={{ color: ai ? color : '#c9c9d1' }}>
                    {category}
                </span>
                {reason && <span className="text-[13px] leading-normal text-[#b4b4be]">{reason}</span>}
            </div>
        </div>
    );
}

function Factors({ factors }: { factors: Record<string, number> }) {
    const { t } = useT();
    const format = useFormat();
    const entries = Object.entries(factors);

    if (entries.length === 0) return null;

    return (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-3">
            {entries.map(([name, raw]) => {
                const value = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
                const percent = Math.round(value * 100);
                const label = matchFactorLabel(name, t);

                return (
                    <li key={name} className="flex flex-col gap-1.5">
                        <div className="flex justify-between text-[13px]">
                            <span className="text-[#c9c9d1]">{label}</span>
                            <span className="font-mono">{format.number(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div
                            role="progressbar"
                            aria-label={label}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={percent}
                            className="h-[5px] overflow-hidden rounded-[3px] bg-[#22222b]"
                        >
                            <div className="h-full" style={{ width: `${percent}%`, backgroundColor: factorColor(value) }} />
                        </div>
                    </li>
                );
            })}
        </ul>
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
        <section aria-labelledby="pipeline-notes" className="flex flex-col gap-3 border-t border-[#22222b] pt-[18px]">
            <div className="flex items-baseline justify-between gap-3">
                <h3 id="pipeline-notes" className="font-display text-[15px] font-semibold">
                    {t('Notes')}
                </h3>
                <span className="text-xs text-[#9a9aa6]">{t('Visible to your hiring team only.')}</span>
            </div>
            {applicant.notes.map((n) => (
                <div key={n.id} className="flex gap-2.5 text-sm">
                    <span
                        aria-hidden="true"
                        className="flex size-[26px] shrink-0 items-center justify-center rounded-[7px] bg-[#3a2420] text-[11px] font-semibold text-[#ffb199]"
                    >
                        {initials(n.author)}
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-[#e4e4e9]">{n.body}</span>
                        <span className="text-xs text-[#8b8b96]">
                            {n.author} ·{' '}
                            {n.at ? format.date(`${n.at.replace(' ', 'T')}Z`, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) : ''}
                        </span>
                    </span>
                </div>
            ))}
            {applicant.notes.length === 0 && <span className="text-sm text-[#8b8b96]">{t('No notes yet.')}</span>}
            <label htmlFor="note" className="sr-only">
                {t('Add a note')}
            </label>
            <div className="flex items-end gap-2">
                <textarea
                    id="note"
                    rows={2}
                    className="text-foreground min-w-0 flex-1 resize-y rounded-[10px] border border-[#262630] bg-[#0f0f14] px-3.5 py-2.5 text-sm leading-normal outline-none placeholder:text-[#7e7e8a]"
                    placeholder={t('Add a note…')}
                    value={data.body}
                    onChange={(e) => setData('body', e.target.value)}
                />
                <Button
                    type="button"
                    variant="outline"
                    className="h-11 rounded-[9px] border-[#2c2c36] bg-transparent px-3.5 text-sm font-medium shadow-none hover:border-[#45454f] hover:bg-[#1c1c25]"
                    onClick={submit}
                    disabled={processing || data.body.trim() === ''}
                >
                    {t('Add note')}
                </Button>
            </div>
        </section>
    );
}

function ApplicantDetail({ applicant, onAct }: { applicant: Applicant; onAct: (applicationId: number, action: StageAction) => void }) {
    const { t } = useT();

    return (
        <section
            aria-labelledby="pipeline-applicant"
            className="flex flex-[2_1_360px] flex-col gap-5 rounded-[18px] border border-[#23232c] bg-[#131319] p-6"
        >
            <div className="flex items-center gap-3.5">
                <Avatar name={applicant.name} className="size-[52px] rounded-[13px] text-[17px]" />
                <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <h2 id="pipeline-applicant" className="font-display text-xl font-semibold">
                        {applicant.name}
                    </h2>
                    <span className="truncate text-[13px] text-[#9a9aa6]">{applicant.email}</span>
                </div>
                <span className="inline-flex h-[26px] items-center rounded-md bg-[#1f1f28] px-2.5 text-xs font-medium text-[#e4e4e9]">
                    {stageLabel(applicant.stage, t)}
                </span>
            </div>

            <ScoreBlock applicant={applicant} />

            {applicant.ai_factors && <Factors factors={applicant.ai_factors} />}

            {applicant.cover_note && (
                <blockquote className="m-0 rounded-[10px] bg-[#0f0f14] px-3.5 py-3 text-sm leading-relaxed text-[#c9c9d1]">
                    “{applicant.cover_note}”
                </blockquote>
            )}

            {/* One-click actions (FR-025/FR-026) */}
            {canAct(applicant.stage) && (
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="cta"
                        className="h-11 flex-[1_1_140px] rounded-[9px] text-[15px]"
                        onClick={() => onAct(applicant.application_id, 'advance')}
                    >
                        {t('Advance')}
                    </Button>
                    <Button type="button" variant="outline" className={ghostButton} onClick={() => onAct(applicant.application_id, 'invite')}>
                        {t('Invite to interview')}
                    </Button>
                    <Button type="button" variant="outline" className={ghostButton} onClick={() => onAct(applicant.application_id, 'request_info')}>
                        {t('Request info')}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className={cn(ghostButton, 'text-[#b4b4be] hover:text-[#b4b4be]')}
                        onClick={() => onAct(applicant.application_id, 'reject')}
                    >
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
    const tone = vacancyStatusTone(vacancy.status);
    const funnel = funnelTiles(analytics.funnel);
    const funnelMax = Math.max(0, ...funnel.map((tile) => tile.count));
    const sorts: Array<{ value: string; label: string }> = [
        { value: 'score_desc', label: t('Best match') },
        { value: 'date', label: t('Newest') },
        { value: 'stage', label: t('Stage') },
    ];
    const sortLabel = (sorts.find((option) => option.value === filters.sort) ?? sorts[0]).label;

    const visit = (categories: string[], sort: string) => {
        router.get(`/employer/vacancies/${vacancy.id}/pipeline`, pipelineParams(categories, sort), {
            preserveScroll: true,
            preserveState: true,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Pipeline — :title', { title: vacancy.title })} />
            <div className="flex w-full max-w-[1240px] flex-col gap-6 px-6 py-[50px] md:px-10">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3.5">
                        <h1 className="font-display text-[34px] font-semibold tracking-[-0.025em]">{vacancy.title}</h1>
                        <span
                            className="inline-flex h-[26px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold"
                            style={{ backgroundColor: tone.background, color: tone.color }}
                        >
                            <span className="size-1.5 rounded-full" style={{ backgroundColor: tone.color }} aria-hidden="true" />
                            {vacancyStatusLabel(vacancy.status, t)}
                        </span>
                    </div>
                    <Link
                        href={`/jobs/${vacancy.slug}`}
                        className="text-foreground inline-flex h-10 items-center gap-2 rounded-[9px] border border-[#2c2c36] px-3.5 text-sm font-medium transition-colors duration-200 ease-in-out hover:border-[#45454f] hover:bg-[#1c1c25]"
                    >
                        {t('View public page')}
                        <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    </Link>
                </div>

                {/* Analytics (FR-029): views and applications, then the six-column funnel */}
                <section aria-label={t('Analytics')} className="flex flex-wrap gap-4">
                    {[
                        { label: t('Views'), value: analytics.views },
                        { label: t('Applications'), value: analytics.applications },
                    ].map((tile) => (
                        <div
                            key={tile.label}
                            data-slot="stat-tile"
                            className="flex flex-[1_1_140px] flex-col gap-1 rounded-2xl border border-[#23232c] bg-[#131319] px-5 py-[18px]"
                        >
                            <span className="text-[13px] text-[#9a9aa6]">{tile.label}</span>
                            <span className="font-display text-[28px] font-semibold">{format.number(tile.value)}</span>
                        </div>
                    ))}
                    <ul className="grid flex-[4_1_520px] grid-cols-6 items-end gap-2.5 rounded-2xl border border-[#23232c] bg-[#131319] px-5 py-[18px]">
                        {funnel.map(({ stage, count }) => (
                            <li key={stage} className="flex min-w-0 flex-col gap-2">
                                <span className="flex h-11 items-end" aria-hidden="true">
                                    <span
                                        className="block w-full rounded"
                                        style={{ height: `${funnelBarHeight(count, funnelMax)}px`, backgroundColor: funnelColor(stage) }}
                                    />
                                </span>
                                <span className="flex justify-between gap-1 text-xs">
                                    <span className="truncate text-[#9a9aa6]">{stageLabel(stage, t)}</span>
                                    <span className="font-mono text-[#e4e4e9]">{format.number(count)}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Category filter (FR-024) and sort */}
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('Filter by AI category')}>
                    <span className="me-1 text-sm text-[#9a9aa6]">{t('Filter:')}</span>
                    {categoryChips(meta.grouped, selectedCategories).map(({ category, count, active }) => {
                        const color = categoryColor(category);

                        return (
                            <button
                                key={category}
                                type="button"
                                aria-pressed={active}
                                onClick={() => visit(toggleCategory(selectedCategories, category), filters.sort)}
                                className={cn(
                                    'inline-flex h-[34px] cursor-pointer items-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors duration-200 ease-in-out hover:border-[#4a4a57] hover:text-white',
                                    active ? 'text-white' : 'border-[#2c2c36] bg-transparent text-[#c9c9d1]',
                                )}
                                style={active ? { backgroundColor: tint(color), borderColor: color } : undefined}
                            >
                                <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: color }} />
                                {matchCategoryLabel(category, t)}
                                <span className="font-mono text-[#9a9aa6]">{format.number(count)}</span>
                            </button>
                        );
                    })}
                    <button
                        type="button"
                        onClick={() => visit([], filters.sort)}
                        className="inline-flex h-[34px] cursor-pointer items-center rounded-lg border border-transparent bg-transparent px-2.5 text-[13px] font-medium text-[#9a9aa6] transition-colors duration-200 ease-in-out hover:border-[#4a4a57] hover:text-white"
                    >
                        {t('Clear')}
                    </button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                className="ms-auto inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#262630] bg-[#131319] px-3 text-[13px] font-medium text-[#c9c9d1] transition-colors duration-200 ease-in-out hover:border-[#45454f] hover:bg-[#1c1c25]"
                            >
                                {t('Sort:')} {sortLabel}
                                <ChevronDown className="size-3" strokeWidth={2.5} aria-hidden="true" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuRadioGroup value={filters.sort} onValueChange={(value) => visit(selectedCategories, value)}>
                                {sorts.map((option) => (
                                    <DropdownMenuRadioItem key={option.value} value={option.value}>
                                        {option.label}
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Master-detail: applicant list and the selected applicant */}
                {selected === null ? (
                    <div className="rounded-[14px] border border-dashed border-[#2c2c36] p-8 text-center text-sm text-[#9a9aa6]">
                        {t('No applicants match the current filters.')}
                    </div>
                ) : (
                    <div className="flex flex-wrap items-start gap-5">
                        <section aria-label={t('Applicants')} className="flex min-w-0 flex-[3_1_420px] flex-col gap-2">
                            <ul className="flex flex-col gap-2">
                                {applicants.map((a) => (
                                    <ApplicantRow
                                        key={a.application_id}
                                        applicant={a}
                                        selected={a.application_id === selected.application_id}
                                        onSelect={() => setSelectedId(a.application_id)}
                                    />
                                ))}
                            </ul>
                        </section>
                        <ApplicantDetail applicant={selected} onAct={act} />
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

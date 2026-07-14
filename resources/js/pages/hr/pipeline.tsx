import HeadingSmall from '@/components/heading-small';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { formatTag } from '@/lib/labels';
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

const CATEGORIES = ['excellent', 'strong', 'good', 'potential', 'weak', 'not_suitable'] as const;

const categoryStyle: Record<string, string> = {
    excellent: 'bg-green-600 text-white',
    strong: 'bg-green-500 text-white',
    good: 'bg-lime-500 text-white',
    potential: 'bg-amber-500 text-white',
    weak: 'bg-orange-500 text-white',
    not_suitable: 'bg-neutral-400 text-white',
};

function ScoreBadge({ score, category, isAi }: { score: number | null; category: string | null; isAi: boolean }) {
    if (score === null) {
        return <Badge variant="outline">pending</Badge>;
    }

    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${categoryStyle[category ?? ''] ?? 'bg-neutral-400 text-white'}`}
            title={isAi ? 'AI match score' : 'Deterministic match score (AI unavailable)'}
        >
            {score}% {formatTag(category)}
            {!isAi && <span aria-hidden>·kw</span>}
        </span>
    );
}

function NotesDialog({ applicant }: { applicant: Applicant }) {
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
                    Notes ({applicant.notes.length})
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>Internal notes — {applicant.name}</DialogTitle>
                <DialogDescription>Visible to your hiring team only.</DialogDescription>
                <ul className="grid max-h-60 gap-2 overflow-y-auto">
                    {applicant.notes.map((n) => (
                        <li key={n.id} className="rounded-md border p-2 text-sm">
                            <p>{n.body}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {n.author} · {n.at}
                            </p>
                        </li>
                    ))}
                    {applicant.notes.length === 0 && <li className="text-sm text-muted-foreground">No notes yet.</li>}
                </ul>
                <textarea
                    rows={3}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    placeholder="Add a note…"
                    value={data.body}
                    onChange={(e) => setData('body', e.target.value)}
                />
                <DialogFooter>
                    <Button onClick={submit} disabled={processing || data.body.trim() === ''}>
                        Add note
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function Pipeline({ vacancy, applicants, meta, analytics, filters }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Vacancies', href: '/employer/vacancies' },
        { title: vacancy.title, href: `/employer/vacancies/${vacancy.id}/pipeline` },
    ];

    const act = (applicationId: number, action: 'invite' | 'request_info' | 'advance' | 'reject') => {
        router.post(`/applications/${applicationId}/action`, { action }, { preserveScroll: true });
    };

    const toggleCategory = (category: string) => {
        const current = filters.category ?? [];
        const next = current.includes(category) ? current.filter((c) => c !== category) : [...current, category];
        router.get(
            `/employer/vacancies/${vacancy.id}/pipeline`,
            { category: next.length ? next : undefined, sort: filters.sort },
            { preserveScroll: true, preserveState: true },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Pipeline — ${vacancy.title}`} />
            <div className="space-y-6 px-4 py-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <HeadingSmall title={vacancy.title} description={`${meta.total} applicants · sorted by match score`} />
                    <Link href={`/jobs/${vacancy.slug}`} className="text-sm underline underline-offset-4">
                        View public page
                    </Link>
                </div>

                {/* Analytics (FR-029) */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                    <div className="rounded-xl border p-3">
                        <p className="text-xs text-muted-foreground">Views</p>
                        <p className="text-xl font-semibold">{analytics.views}</p>
                    </div>
                    <div className="rounded-xl border p-3">
                        <p className="text-xs text-muted-foreground">Applications</p>
                        <p className="text-xl font-semibold">{analytics.applications}</p>
                    </div>
                    {Object.entries(analytics.funnel).map(([stage, n]) => (
                        <div key={stage} className="rounded-xl border p-3">
                            <p className="text-xs text-muted-foreground">{formatTag(stage)}</p>
                            <p className="text-xl font-semibold">{n}</p>
                        </div>
                    ))}
                </div>

                {/* Category filter (FR-024) */}
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by AI category">
                    <span className="text-sm text-muted-foreground">Filter:</span>
                    {CATEGORIES.map((c) => {
                        const active = (filters.category ?? []).includes(c);
                        const count = meta.grouped?.[c] ?? 0;
                        return (
                            <button
                                key={c}
                                type="button"
                                aria-pressed={active}
                                onClick={() => toggleCategory(c)}
                                className={`rounded-full border px-3 py-1 text-sm transition-colors duration-200 ease-in-out ${
                                    active ? 'border-transparent bg-foreground text-background' : 'hover:bg-accent'
                                }`}
                            >
                                {formatTag(c)} ({count})
                            </button>
                        );
                    })}
                    {(filters.category ?? []).length > 0 && (
                        <Button variant="ghost" size="sm" onClick={() => router.get(`/employer/vacancies/${vacancy.id}/pipeline`)}>
                            Clear
                        </Button>
                    )}
                </div>

                {/* Applicant list */}
                {applicants.length === 0 && (
                    <div className="rounded-xl border p-8 text-center">
                        <p className="font-medium">No applicants match the current filters.</p>
                    </div>
                )}

                <ul className="grid gap-3">
                    {applicants.map((a) => (
                        <li key={a.application_id} className="rounded-xl border p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p className="font-medium">
                                        {a.name} {a.is_guest && <Badge variant="outline">guest</Badge>}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {a.headline ?? a.email}
                                        {a.seniority ? ` · ${a.seniority}` : ''}
                                        {a.years_experience != null ? ` · ${a.years_experience} yrs` : ''}
                                        {` · applied ${a.applied_at}`}
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        <Badge variant="secondary">{formatTag(a.stage)}</Badge>
                                        {a.technologies.slice(0, 5).map((t) => (
                                            <Badge key={t} variant="outline">
                                                {t}
                                            </Badge>
                                        ))}
                                    </div>
                                    {a.cover_note && <p className="mt-2 text-sm text-muted-foreground italic">“{a.cover_note}”</p>}
                                </div>

                                <div className="flex flex-col items-end gap-2">
                                    <ScoreBadge score={a.ai_match_score} category={a.ai_category} isAi={a.is_ai_scored} />
                                    {a.ai_factors && (
                                        <p className="text-xs text-muted-foreground">
                                            {Object.entries(a.ai_factors)
                                                .map(([k, v]) => `${k} ${Math.round((v as number) * 100)}%`)
                                                .join(' · ')}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* One-click actions (FR-025/FR-026) */}
                            {a.stage !== 'rejected' && a.stage !== 'hired' && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <Button size="sm" variant="secondary" onClick={() => act(a.application_id, 'invite')}>
                                        Invite to interview
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => act(a.application_id, 'advance')}>
                                        Advance
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => act(a.application_id, 'request_info')}>
                                        Request info
                                    </Button>
                                    <Button size="sm" variant="destructive" onClick={() => act(a.application_id, 'reject')}>
                                        Decline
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

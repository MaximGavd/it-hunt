<?php

namespace App\Http\Controllers\Employer;

use App\Http\Controllers\Controller;
use App\Jobs\GenerateVacancyEmbedding;
use App\Models\Application;
use App\Models\AuditLog;
use App\Models\Company;
use App\Models\Vacancy;
use App\Models\VacancyView;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Employer vacancy management (spec 001 T031, FR-022; publish gate FR-021).
 */
class VacancyController extends Controller
{
    public function index(Request $request): Response
    {
        $company = $request->user()->companies()->first();

        $newSince = now()->subDays(7);

        $vacancies = $company === null ? collect() : $company->vacancies()
            ->withCount(['applications', 'views'])
            ->withCount(['applications as new_count' => fn ($q) => $q->where('created_at', '>=', $newSince)])
            ->withMax('applications as top_match', 'ai_match_score')
            ->latest()
            ->get()
            ->map(fn (Vacancy $v) => [
                'id' => $v->id,
                'slug' => $v->slug,
                'title' => $v->title,
                'status' => $v->status,
                'seniority' => $v->seniority,
                'work_type' => $v->work_type,
                'salary' => $v->salaryOriginalBlock(),
                'applications_count' => $v->applications_count,
                'new_count' => $v->new_count,
                'top_match' => $v->top_match === null ? null : (int) $v->top_match,
                'views_count' => $v->views_count,
                'published_at' => $v->published_at?->toDateString(),
            ]);

        return Inertia::render('employer/vacancies/index', [
            'company' => $company ? [
                'name' => $company->name,
                'verification_status' => $company->verification_status,
            ] : null,
            'summary' => $this->summary($company, $newSince),
            'vacancies' => $vacancies,
        ]);
    }

    /**
     * Numbers behind the index tiles (spec 019): applications and views cover all of the company's
     * vacancies; "new" is the last 7 days; excellent matches count published vacancies only.
     *
     * @return array<string, int>
     */
    private function summary(?Company $company, Carbon $newSince): array
    {
        if ($company === null) {
            return ['published' => 0, 'applications' => 0, 'new_applications' => 0, 'excellent_matches' => 0, 'views' => 0];
        }

        $allIds = $company->vacancies()->select('vacancies.id');
        $publishedIds = $company->vacancies()->where('status', 'published')->select('vacancies.id');
        $applications = Application::query()->whereIn('vacancy_id', $allIds);

        return [
            'published' => $company->vacancies()->where('status', 'published')->count(),
            'applications' => (clone $applications)->count(),
            'new_applications' => (clone $applications)->where('created_at', '>=', $newSince)->count(),
            'excellent_matches' => Application::query()
                ->whereIn('vacancy_id', $publishedIds)
                ->where('ai_category', 'excellent')
                ->count(),
            'views' => VacancyView::query()->whereIn('vacancy_id', $allIds)->count(),
        ];
    }

    public function create(Request $request): Response
    {
        return $this->form($request, null);
    }

    public function edit(Request $request, Vacancy $vacancy): Response
    {
        $this->authorize('manage', $vacancy);

        return $this->form($request, $vacancy);
    }

    public function store(Request $request): RedirectResponse
    {
        $company = $request->user()->companies()->firstOrFail();

        $validated = $this->validated($request);

        $vacancy = $company->vacancies()->create($validated + [
            'slug' => $this->uniqueSlug($validated['title'], $company->name),
            'status' => 'draft',
        ]);

        GenerateVacancyEmbedding::dispatch($vacancy);
        AuditLog::record('vacancy.created', $vacancy, $request->user()->id);

        return redirect()->route('employer.vacancies.index')->with('success', __('Vacancy created as draft.'));
    }

    public function update(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $this->authorize('manage', $vacancy);

        $vacancy->update($this->validated($request));
        GenerateVacancyEmbedding::dispatch($vacancy);

        return back()->with('success', __('Vacancy updated.'));
    }

    /** Publish gate: requires a verified company (FR-021, contracts/vacancies.md → 403). */
    public function publish(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $this->authorize('manage', $vacancy);

        abort_unless($vacancy->company->isVerified(), 403, __('Company must be verified before publishing vacancies.'));

        $vacancy->update(['status' => 'published', 'published_at' => now(), 'closed_at' => null]);
        GenerateVacancyEmbedding::dispatch($vacancy);
        AuditLog::record('vacancy.published', $vacancy, $request->user()->id);

        return back()->with('success', __('Vacancy published.'));
    }

    public function close(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $this->authorize('manage', $vacancy);

        $vacancy->update(['status' => 'closed', 'closed_at' => now()]);
        AuditLog::record('vacancy.closed', $vacancy, $request->user()->id);

        return back()->with('success', __('Vacancy closed.'));
    }

    public function destroy(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $this->authorize('manage', $vacancy);

        $vacancy->delete();
        AuditLog::record('vacancy.deleted', $vacancy, $request->user()->id);

        return redirect()->route('employer.vacancies.index')->with('success', __('Vacancy deleted.'));
    }

    private function form(Request $request, ?Vacancy $vacancy): Response
    {
        $company = $request->user()->companies()->first();

        return Inertia::render('employer/vacancies/form', [
            'company' => $company ? [
                'name' => $company->name,
                'verification_status' => $company->verification_status,
            ] : null,
            'vacancy' => $vacancy ? [
                'id' => $vacancy->id,
                'title' => $vacancy->title,
                'description' => $vacancy->description,
                'required_skills' => $vacancy->required_skills ?? [],
                'technologies' => $vacancy->technologies ?? [],
                'seniority' => $vacancy->seniority,
                'languages' => $vacancy->languages ?? [],
                'salary_min' => $vacancy->salary_min,
                'salary_max' => $vacancy->salary_max,
                'currency' => $vacancy->currency,
                'salary_period' => $vacancy->salary_period,
                'salary_basis' => $vacancy->salary_basis,
                'work_type' => $vacancy->work_type,
                'office_days' => $vacancy->office_days,
                'work_from_moldova' => $vacancy->work_from_moldova,
                'team_languages' => $vacancy->team_languages ?? [],
                'interview_languages' => $vacancy->interview_languages ?? [],
                'hiring_stages' => $vacancy->hiring_stages ?? [],
                'employment_type' => $vacancy->employment_type,
                'location' => $vacancy->location,
                'status' => $vacancy->status,
            ] : null,
        ]);
    }

    /**
     * The pilot terms (spec 028 AC-2, AC-3) are all optional: a missing value stays NULL, which the
     * public page labels as not stated. Lists are trimmed and an empty list is stored as NULL, so
     * "no languages given" and "not asked" are the same unknown.
     */
    private function validated(Request $request): array
    {
        $validated = $this->validatedFields($request);

        foreach (['team_languages', 'interview_languages', 'hiring_stages'] as $list) {
            if (array_key_exists($list, $validated)) {
                $items = array_values(array_filter(array_map(fn (mixed $item) => trim((string) $item), $validated[$list] ?? []), fn (string $item) => $item !== ''));
                $validated[$list] = $items === [] ? null : $items;
            }
        }

        return $validated;
    }

    private function validatedFields(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'description' => ['required', 'string', 'max:20000'],
            'required_skills' => ['nullable', 'array'],
            'required_skills.*' => ['string', 'max:60'],
            'technologies' => ['nullable', 'array'],
            'technologies.*' => ['string', 'max:60'],
            'seniority' => ['nullable', 'in:junior,mid,senior,lead'],
            'languages' => ['nullable', 'array'],
            'languages.*' => ['string', 'max:60'],
            'salary_min' => ['nullable', 'integer', 'min:0'],
            'salary_max' => ['nullable', 'integer', 'min:0', 'gte:salary_min'],
            'currency' => ['nullable', 'string', 'size:3'],
            'salary_period' => ['nullable', Rule::in(Vacancy::SALARY_PERIODS)],
            'salary_basis' => ['nullable', Rule::in(Vacancy::SALARY_BASES)],
            'work_type' => ['nullable', 'in:remote,hybrid,office'],
            'office_days' => ['nullable', 'integer', 'min:0', 'max:7'],
            'work_from_moldova' => ['nullable', 'boolean'],
            'team_languages' => ['nullable', 'array', 'max:10'],
            'team_languages.*' => ['nullable', 'string', 'max:60'],
            'interview_languages' => ['nullable', 'array', 'max:10'],
            'interview_languages.*' => ['nullable', 'string', 'max:60'],
            'hiring_stages' => ['nullable', 'array', 'max:10'],
            'hiring_stages.*' => ['nullable', 'string', 'max:80'],
            'employment_type' => ['nullable', 'in:full,part,contract,intern'],
            'location' => ['nullable', 'string', 'max:120'],
        ]);
    }

    private function uniqueSlug(string $title, string $companyName): string
    {
        $base = Str::slug($title.'-'.$companyName);
        $slug = $base;
        $i = 2;
        while (Vacancy::withTrashed()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}

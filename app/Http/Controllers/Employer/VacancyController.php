<?php

namespace App\Http\Controllers\Employer;

use App\Http\Controllers\Controller;
use App\Jobs\GenerateVacancyEmbedding;
use App\Models\AuditLog;
use App\Models\Vacancy;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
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

        $vacancies = $company === null ? collect() : $company->vacancies()
            ->withCount(['applications', 'views'])
            ->latest()
            ->get()
            ->map(fn (Vacancy $v) => [
                'id' => $v->id,
                'slug' => $v->slug,
                'title' => $v->title,
                'status' => $v->status,
                'seniority' => $v->seniority,
                'applications_count' => $v->applications_count,
                'views_count' => $v->views_count,
                'published_at' => $v->published_at?->toDateString(),
            ]);

        return Inertia::render('employer/vacancies/index', [
            'company' => $company ? [
                'name' => $company->name,
                'verification_status' => $company->verification_status,
            ] : null,
            'vacancies' => $vacancies,
        ]);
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
                'work_type' => $vacancy->work_type,
                'employment_type' => $vacancy->employment_type,
                'location' => $vacancy->location,
                'status' => $vacancy->status,
            ] : null,
        ]);
    }

    private function validated(Request $request): array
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
            'work_type' => ['nullable', 'in:remote,hybrid,office'],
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

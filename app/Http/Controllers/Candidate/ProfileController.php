<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use App\Models\CandidateProfile;
use App\Models\Company;
use App\Services\Profile\ProfileStrength;
use App\Services\Profile\SkillSuggestions;
use App\Services\Profile\DiscoveryProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Candidate profile create/edit (spec 001 T024a, FR-005).
 */
class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        $profile = $request->user()->candidateProfile;
        $previewProfile = $profile ?? new CandidateProfile;

        return Inertia::render('candidate/profile', [
            'profile' => $profile ? [
                'headline' => $profile->headline,
                'bio' => $profile->bio,
                'seniority' => $profile->seniority,
                'years_experience' => $profile->years_experience,
                'skills' => $profile->skills ?? [],
                'technologies' => $profile->technologies ?? [],
                'languages' => $profile->languages ?? [],
                'github_url' => $profile->github_url,
                'linkedin_url' => $profile->linkedin_url,
                'portfolio_url' => $profile->portfolio_url,
                'salary_min' => $profile->salary_min,
                'salary_max' => $profile->salary_max,
                'salary_currency' => $profile->salary_currency,
                'salary_period' => $profile->salary_period,
                'salary_basis' => $profile->salary_basis,
                'required_conditions' => $profile->required_conditions ?? [],
                'open_to_offers' => (bool) $profile->open_to_offers,
                'discovery_paused_until' => $profile->discovery_paused_until?->toISOString(),
                'pause_discovery' => $profile->discovery_paused_until?->isFuture() ?? false,
                'excluded_company_ids' => $profile->excludedCompanies()->pluck('companies.id')->all(),
                'work_types' => $profile->work_types ?? [],
                'preferred_locations' => $profile->preferred_locations ?? [],
            ] : null,
            // Spec 016 T005 and T006: counted from stored data only, no model, no personal data.
            'strength' => ProfileStrength::percent($profile),
            'suggestions' => SkillSuggestions::for($profile?->skills ?? []),
            'companies' => Company::query()
                ->where('verification_status', 'verified')
                ->orderBy('name')
                ->get(['id', 'name']),
            'discoveryPreview' => DiscoveryProfile::for($previewProfile),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'headline' => ['nullable', 'string', 'max:160'],
            'bio' => ['nullable', 'string', 'max:5000'],
            'seniority' => ['nullable', 'in:junior,mid,senior,lead'],
            'years_experience' => ['nullable', 'integer', 'min:0', 'max:60'],
            'skills' => ['nullable', 'array'],
            'skills.*' => ['string', 'max:60'],
            'technologies' => ['nullable', 'array'],
            'technologies.*' => ['string', 'max:60'],
            'languages' => ['nullable', 'array'],
            'languages.*' => ['string', 'max:60'],
            'github_url' => ['nullable', 'url', 'max:255'],
            'linkedin_url' => ['nullable', 'url', 'max:255'],
            'portfolio_url' => ['nullable', 'url', 'max:255'],
            'salary_min' => ['nullable', 'integer', 'min:0'],
            'salary_max' => ['nullable', 'integer', 'min:0', 'gte:salary_min'],
            'salary_currency' => ['nullable', 'required_with:salary_min,salary_max', 'in:EUR,USD,MDL'],
            'salary_period' => ['nullable', 'required_with:salary_min,salary_max', 'in:hour,day,month,year'],
            'salary_basis' => ['nullable', 'required_with:salary_min,salary_max', 'in:gross,net'],
            'required_conditions' => ['nullable', 'array'],
            'required_conditions.*' => ['distinct', 'in:salary,work_types,locations'],
            'open_to_offers' => ['sometimes', 'boolean'],
            'pause_discovery' => ['sometimes', 'boolean'],
            'excluded_company_ids' => ['sometimes', 'array', 'max:1000'],
            'excluded_company_ids.*' => ['integer', 'distinct', 'exists:companies,id'],
            'work_types' => ['nullable', 'array', 'max:3'],
            'work_types.*' => ['distinct', 'in:remote,hybrid,office'],
            'preferred_locations' => ['nullable', 'array'],
            'preferred_locations.*' => ['string', 'max:60'],
        ]);

        // Stored in a fixed order, and an empty set is stored as no preference (spec 025 FR-902).
        if (array_key_exists('work_types', $validated)) {
            $chosen = array_values(array_intersect(['remote', 'hybrid', 'office'], $validated['work_types'] ?? []));
            $validated['work_types'] = $chosen ?: null;
        }

        $excludedCompanyIds = $validated['excluded_company_ids'] ?? null;
        unset($validated['excluded_company_ids']);
        $pauseDiscovery = (bool) ($validated['pause_discovery'] ?? false);
        unset($validated['pause_discovery']);

        DB::transaction(function () use ($request, $validated, $excludedCompanyIds, $pauseDiscovery): void {
            /** @var CandidateProfile $profile */
            $profile = CandidateProfile::updateOrCreate(
                ['user_id' => $request->user()->id],
                $validated,
            );

            $pausedUntil = $profile->discovery_paused_until;
            if ($pauseDiscovery) {
                if ($pausedUntil === null || ! $pausedUntil->isFuture()) {
                    $profile->forceFill(['discovery_paused_until' => now()->addDays(14)])->save();
                }
            } elseif (array_key_exists('pause_discovery', $request->all())) {
                $profile->forceFill(['discovery_paused_until' => null])->save();
            }

            if ($excludedCompanyIds !== null) {
                $profile->excludedCompanies()->sync($excludedCompanyIds);
            }
        });

        return back()->with('success', __('Profile saved.'));
    }
}

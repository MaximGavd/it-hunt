<?php

namespace App\Services\Profile;

use App\Models\CandidateProfile;
use App\Models\Company;

/**
 * The pre-consent discovery payload. Keep this allowlist structured-only and
 * reuse it for the candidate's preview so private profile fields cannot drift in.
 */
class DiscoveryProfile
{
    /** @return array<string, mixed> */
    public static function for(CandidateProfile $profile): array
    {
        return [
            'seniority' => $profile->seniority,
            'years_experience' => $profile->years_experience,
            'skills' => $profile->skills ?? [],
            'technologies' => $profile->technologies ?? [],
            'languages' => $profile->languages ?? [],
            'work_types' => $profile->work_types ?? [],
            'preferred_locations' => $profile->preferred_locations ?? [],
            'salary_min' => $profile->salary_min,
            'salary_max' => $profile->salary_max,
            'salary_currency' => $profile->salary_currency,
            'salary_period' => $profile->salary_period,
            'salary_basis' => $profile->salary_basis,
            'required_conditions' => $profile->required_conditions ?? [],
        ];
    }

    public static function isAvailable(CandidateProfile $profile): bool
    {
        return (bool) $profile->open_to_offers
            && ($profile->discovery_paused_until === null || $profile->discovery_paused_until->isPast());
    }

    public static function isVisibleToCompany(CandidateProfile $profile, Company $company): bool
    {
        return self::isAvailable($profile)
            && ! $profile->excludedCompanies()->whereKey($company->getKey())->exists();
    }
}

<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Vacancy;

/**
 * Vacancy authorization (spec 001 T010, FR-041).
 */
class VacancyPolicy
{
    /** Manage = edit/publish/close/delete + view pipeline. Company members and admins only. */
    public function manage(User $user, Vacancy $vacancy): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->companyMemberships()
            ->where('company_id', $vacancy->company_id)
            ->exists();
    }
}

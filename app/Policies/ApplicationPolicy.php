<?php

namespace App\Policies;

use App\Models\Application;
use App\Models\User;

/**
 * Application authorization (spec 001 T010): HR of the vacancy's company + admins.
 */
class ApplicationPolicy
{
    public function manage(User $user, Application $application): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->companyMemberships()
            ->where('company_id', $application->vacancy?->company_id)
            ->exists();
    }
}

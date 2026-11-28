<?php

namespace App\Jobs;

use App\Models\CandidateProfile;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

/**
 * Extracts skills/seniority/experience from an uploaded resume (spec 001 T047/US5).
 * No-op while AI is disabled — candidates always retain the manual path (FR-011).
 */
class ParseResume implements ShouldQueue
{
    use Queueable;

    public function __construct(public CandidateProfile $profile)
    {
    }

    public function handle(): void
    {
        if (! config('ai.enabled')) {
            return;
        }

        // TODO(001-US5): extract skills/technologies/seniority/experience and
        // stage them for candidate confirmation before applying to the profile.
        Log::info('ParseResume pending provider implementation', [
            'candidate_profile_id' => $this->profile->id,
        ]);
    }
}

<?php

namespace App\Jobs;

use App\Models\CandidateProfile;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

/**
 * Generates the candidate-profile embedding (spec 001 T012/T049).
 * No-op while AI is disabled (FR-046).
 */
class GenerateProfileEmbedding implements ShouldQueue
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

        // TODO(001-US4): call the embedding provider and persist to candidate_profiles.embedding.
        Log::info('GenerateProfileEmbedding pending provider implementation', [
            'candidate_profile_id' => $this->profile->id,
        ]);
    }
}

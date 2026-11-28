<?php

namespace App\Jobs;

use App\Models\Application;
use App\Services\Ai\AiMatchingService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;

/**
 * Computes the Match Score for an application (spec 001 T026, FR-023).
 *
 * Registered candidates are scored from their profile; guest applications
 * (FR-007a) are scored from the uploaded resume text. Uses whatever
 * AiMatchingService is bound — the deterministic fallback when AI is off.
 */
class ScoreApplication implements ShouldQueue
{
    use Queueable;

    public function __construct(public Application $application)
    {
    }

    public function handle(AiMatchingService $matcher): void
    {
        $application = $this->application->fresh(['vacancy', 'candidateProfile']);

        if ($application === null || $application->vacancy === null) {
            return;
        }

        if ($application->candidateProfile !== null) {
            $result = $matcher->score($application->vacancy, $application->candidateProfile);
        } else {
            $text = $this->guestResumeText($application);
            $result = $matcher->scoreText($application->vacancy, $text);
        }

        $application->update([
            'ai_match_score' => $result->score,
            'ai_category' => $result->category,
            'ai_factors' => $result->factors,
            'ai_scored_at' => now(),
            'is_ai_scored' => $result->isAiScored,
        ]);
    }

    private function guestResumeText(Application $application): string
    {
        $text = trim(($application->guest_name ?? '').' '.($application->cover_note ?? ''));

        $path = $application->guest_resume_path;
        if ($path && Storage::exists($path)) {
            // Plain-text extraction only at this stage; rich parsing is ParseResume's job.
            $text .= ' '.Storage::get($path);
        }

        return $text;
    }
}

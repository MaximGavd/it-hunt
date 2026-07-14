<?php

namespace App\Jobs;

use App\Models\Vacancy;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

/**
 * Generates the vacancy embedding for semantic search (spec 001 T012/T031).
 *
 * Requires an embedding provider + pgvector; with AI disabled this is a
 * deliberate no-op so publishing never depends on AI availability (FR-046).
 */
class GenerateVacancyEmbedding implements ShouldQueue
{
    use Queueable;

    public function __construct(public Vacancy $vacancy)
    {
    }

    public function handle(): void
    {
        if (! config('ai.enabled')) {
            return;
        }

        // TODO(001-US1): call the embedding provider and persist to vacancies.embedding.
        Log::info('GenerateVacancyEmbedding pending provider implementation', [
            'vacancy_id' => $this->vacancy->id,
        ]);
    }
}

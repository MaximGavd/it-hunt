<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Application extends Model
{
    protected $fillable = [
        'vacancy_id', 'candidate_profile_id',
        'guest_email', 'guest_name', 'guest_resume_path',
        'stage', 'ai_match_score', 'ai_category', 'ai_factors',
        'ai_scored_at', 'is_ai_scored', 'cover_note', 'locale',
    ];

    protected function casts(): array
    {
        return [
            'ai_factors' => 'array',
            'ai_scored_at' => 'datetime',
            'is_ai_scored' => 'boolean',
        ];
    }

    /** True when this is a guest application (no linked candidate profile). */
    public function isGuest(): bool
    {
        return $this->candidate_profile_id === null;
    }

    public function vacancy(): BelongsTo
    {
        return $this->belongsTo(Vacancy::class);
    }

    public function candidateProfile(): BelongsTo
    {
        return $this->belongsTo(CandidateProfile::class);
    }

    public function stageEvents(): HasMany
    {
        return $this->hasMany(ApplicationStageEvent::class);
    }

    public function notes(): HasMany
    {
        return $this->hasMany(ApplicationNote::class);
    }
}

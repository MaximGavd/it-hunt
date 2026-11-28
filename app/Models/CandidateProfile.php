<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class CandidateProfile extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id', 'headline', 'bio', 'seniority', 'years_experience',
        'skills', 'technologies', 'languages',
        'github_url', 'linkedin_url', 'portfolio_url',
        'salary_min', 'salary_max', 'work_type', 'work_types', 'preferred_locations',
        'preferred_company_size', 'resume_path', 'resume_parsed_at',
        'open_to_offers', 'discovery_paused_until', 'salary_currency', 'salary_period',
        'salary_basis', 'required_conditions',
    ];

    protected function casts(): array
    {
        return [
            'skills' => 'array',
            'technologies' => 'array',
            'languages' => 'array',
            'work_types' => 'array',
            'preferred_locations' => 'array',
            'resume_parsed_at' => 'datetime',
            'open_to_offers' => 'boolean',
            'discovery_paused_until' => 'datetime',
            'required_conditions' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class);
    }

    public function savedJobs(): HasMany
    {
        return $this->hasMany(SavedJob::class);
    }

    public function savedSearches(): HasMany
    {
        return $this->hasMany(SavedSearch::class);
    }

    public function excludedCompanies(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Company::class, 'candidate_excluded_companies')->withTimestamps();
    }
}

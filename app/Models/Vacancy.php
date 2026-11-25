<?php

namespace App\Models;

use App\Models\Concerns\HasContentTranslations;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Vacancy extends Model
{
    use HasContentTranslations, SoftDeletes;

    protected $table = 'vacancies';

    protected $fillable = [
        'company_id', 'slug', 'title', 'description',
        'required_skills', 'technologies', 'seniority', 'languages',
        'salary_min', 'salary_max', 'currency',
        'work_type', 'employment_type', 'location',
        'status', 'published_at', 'closed_at',
        'meta_title', 'meta_description',
    ];

    protected function casts(): array
    {
        return [
            'required_skills' => 'array',
            'technologies' => 'array',
            'languages' => 'array',
            'published_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function isPublished(): bool
    {
        return $this->status === 'published';
    }

    /**
     * Authoritative published salary for Talent Inertia props (FR-310, FR-312).
     *
     * @return array{original: array{min: int|null, max: int|null, currency: string|null, period?: string}}|null
     */
    public function salaryOriginalBlock(): ?array
    {
        if ($this->salary_min === null && $this->salary_max === null) {
            return null;
        }

        $original = [
            'min' => $this->salary_min !== null ? (int) $this->salary_min : null,
            'max' => $this->salary_max !== null ? (int) $this->salary_max : null,
            'currency' => $this->currency,
        ];

        $period = $this->getAttribute('salary_period');
        if (is_string($period) && $period !== '') {
            $original['period'] = $period;
        }

        return ['original' => $original];
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class);
    }

    public function views(): HasMany
    {
        return $this->hasMany(VacancyView::class);
    }
}

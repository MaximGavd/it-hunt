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

    /** Accepted `salary_period` and `salary_basis` values (spec 028 AC-2); NULL means not stated. */
    public const SALARY_PERIODS = ['hour', 'day', 'month', 'year'];

    public const SALARY_BASES = ['gross', 'net'];

    protected $fillable = [
        'company_id', 'slug', 'title', 'description',
        'required_skills', 'technologies', 'seniority', 'languages',
        'salary_min', 'salary_max', 'currency', 'salary_period', 'salary_basis',
        'work_type', 'office_days', 'work_from_moldova', 'employment_type', 'location',
        'team_languages', 'interview_languages', 'hiring_stages',
        'status', 'published_at', 'closed_at',
        'meta_title', 'meta_description',
    ];

    protected function casts(): array
    {
        return [
            'required_skills' => 'array',
            'technologies' => 'array',
            'languages' => 'array',
            'team_languages' => 'array',
            'interview_languages' => 'array',
            'hiring_stages' => 'array',
            'office_days' => 'integer',
            'work_from_moldova' => 'boolean',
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
     * `period` and `basis` appear only when the employer stated them; a missing one is never filled in.
     *
     * @return array{original: array{min: int|null, max: int|null, currency: string|null, period?: string, basis?: string}}|null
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

        $basis = $this->getAttribute('salary_basis');
        if (is_string($basis) && $basis !== '') {
            $original['basis'] = $basis;
        }

        return ['original' => $original];
    }

    /**
     * Pilot terms for the public vacancy page (spec 028 AC-3). `null` is "not stated"; it is never
     * turned into `false`, `0` or an empty list, so the page can label what the employer left open.
     * An empty list reads as not stated too.
     *
     * @return array{office_days: int|null, work_from_moldova: bool|null, team_languages: list<string>|null, interview_languages: list<string>|null, hiring_stages: list<string>|null}
     */
    public function termsBlock(): array
    {
        $list = fn (string $attribute): ?array => empty($this->getAttribute($attribute))
            ? null
            : array_values($this->getAttribute($attribute));

        return [
            'office_days' => $this->office_days,
            'work_from_moldova' => $this->work_from_moldova,
            'team_languages' => $list('team_languages'),
            'interview_languages' => $list('interview_languages'),
            'hiring_stages' => $list('hiring_stages'),
        ];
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

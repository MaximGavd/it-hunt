<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Vacancy extends Model
{
    use SoftDeletes;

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

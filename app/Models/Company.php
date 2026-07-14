<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Company extends Model
{
    use SoftDeletes;

    protected $table = 'companies';

    protected $fillable = [
        'name', 'slug', 'description', 'size', 'website', 'logo_path',
        'mail', 'tel', 'verification_status', 'verified_at',
    ];

    protected function casts(): array
    {
        return ['verified_at' => 'datetime'];
    }

    public function isVerified(): bool
    {
        return $this->verification_status === 'verified';
    }

    public function vacancies(): HasMany
    {
        return $this->hasMany(Vacancy::class);
    }

    public function members(): HasMany
    {
        return $this->hasMany(CompanyMember::class);
    }

    public function responseTemplates(): HasMany
    {
        return $this->hasMany(ResponseTemplate::class);
    }

    /** Legacy relation retained during the Service → Vacancy migration. */
    public function services(): HasMany
    {
        return $this->hasMany(Service::class);
    }
}

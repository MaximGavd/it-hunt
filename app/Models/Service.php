<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Legacy entity from the initial starter. Retained (and now namespaced under App\Models)
 * during the migration to the canonical {@see Vacancy}. New code should use Vacancy.
 */
class Service extends Model
{
    protected $table = 'services';

    protected $fillable = ['name', 'description', 'company_id'];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }
}

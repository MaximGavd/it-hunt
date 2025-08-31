<?php

namespace App;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Service extends Model
{
    protected $table = 'services';

    public function company(): BelongsTo {
        return $this->belongsTo(Company::class);
    }
}

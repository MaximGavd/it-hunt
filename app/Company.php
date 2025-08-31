<?php

namespace App;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Company extends Model
{
    protected $table = 'companies';
    protected $fillable = ['name', 'mail', 'tel'];


    public function services(): hasMany {
        return $this->hasMany(Service::class);
    }
}

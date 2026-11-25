<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;

class ExchangeRate extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'base_currency', 'quote_currency', 'rate', 'source', 'fetched_at',
    ];

    protected function casts(): array
    {
        return [
            'rate' => 'float',
            'fetched_at' => 'datetime',
        ];
    }

    public function pairKey(): string
    {
        return $this->base_currency.'_'.$this->quote_currency;
    }

    /** Latest stored row per (base, quote) pair (FR-311). */
    public static function latestPerPair(): Collection
    {
        $grouped = static::query()
            ->select('base_currency', 'quote_currency')
            ->selectRaw('MAX(fetched_at) as fetched_at')
            ->groupBy('base_currency', 'quote_currency')
            ->get();

        if ($grouped->isEmpty()) {
            return new Collection;
        }

        return static::query()
            ->where(function ($query) use ($grouped) {
                foreach ($grouped as $row) {
                    $query->orWhere(function ($inner) use ($row) {
                        $inner->where('base_currency', $row->base_currency)
                            ->where('quote_currency', $row->quote_currency)
                            ->where('fetched_at', $row->fetched_at);
                    });
                }
            })
            ->get()
            ->unique(fn (self $rate) => $rate->pairKey())
            ->values();
    }
}

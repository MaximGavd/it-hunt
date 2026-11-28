<?php

namespace App\Services\Salary;

use App\Models\ExchangeRate;
use Carbon\CarbonImmutable;

/**
 * Compact Inertia exchangeRates map from the latest stored pair plus EUR pivot
 * cross-rates when a direct pair is missing (FR-311, FR-313).
 *
 * @phpstan-type RateEntry array{rate: float, as_of: string, source: string}
 */
class ExchangeRateSnapshot
{
    /**
     * @return array<string, RateEntry>
     */
    public function toArray(): array
    {
        $supported = array_map('strtoupper', config('currency.supported', ['MDL', 'EUR', 'USD']));
        $pivot = strtoupper((string) config('currency.pivot', 'EUR'));
        $latest = [];

        foreach (ExchangeRate::latestPerPair() as $row) {
            $latest[$row->pairKey()] = [
                'rate' => (float) $row->rate,
                'as_of' => $row->fetched_at->toIso8601String(),
                'source' => $row->source,
            ];
        }

        $snapshot = [];

        foreach ($supported as $code) {
            $snapshot[$code.'_'.$code] = [
                'rate' => 1.0,
                'as_of' => now()->toIso8601String(),
                'source' => 'identity',
            ];
        }

        foreach ($supported as $base) {
            foreach ($supported as $quote) {
                if ($base === $quote) {
                    continue;
                }

                $direct = $this->storedOrInverse($base, $quote, $latest);
                if ($direct !== null) {
                    $snapshot[$base.'_'.$quote] = $direct;

                    continue;
                }

                $pivoted = $this->viaPivot($base, $quote, $pivot, $latest);
                if ($pivoted !== null) {
                    $snapshot[$base.'_'.$quote] = $pivoted;
                }
            }
        }

        return $snapshot;
    }

    /**
     * @param  array<string, RateEntry>  $latest
     * @return RateEntry|null
     */
    private function storedOrInverse(string $base, string $quote, array $latest): ?array
    {
        $directKey = $base.'_'.$quote;
        if (isset($latest[$directKey]) && $latest[$directKey]['rate'] > 0) {
            return $latest[$directKey];
        }

        $inverseKey = $quote.'_'.$base;
        if (isset($latest[$inverseKey]) && $latest[$inverseKey]['rate'] > 0) {
            return [
                'rate' => 1 / $latest[$inverseKey]['rate'],
                'as_of' => $latest[$inverseKey]['as_of'],
                'source' => $latest[$inverseKey]['source'],
            ];
        }

        return null;
    }

    /**
     * @param  array<string, RateEntry>  $latest
     * @return RateEntry|null
     */
    private function viaPivot(string $base, string $quote, string $pivot, array $latest): ?array
    {
        if ($base === $pivot || $quote === $pivot) {
            return null;
        }

        $toPivot = $this->storedOrInverse($base, $pivot, $latest);
        $fromPivot = $this->storedOrInverse($pivot, $quote, $latest);

        if ($toPivot === null || $fromPivot === null) {
            return null;
        }

        $asOf = $this->earlierAsOf($toPivot['as_of'], $fromPivot['as_of']);

        return [
            'rate' => $toPivot['rate'] * $fromPivot['rate'],
            'as_of' => $asOf,
            'source' => 'eur-pivot',
        ];
    }

    private function earlierAsOf(string $left, string $right): string
    {
        $leftAt = CarbonImmutable::parse($left);
        $rightAt = CarbonImmutable::parse($right);

        return $leftAt->lte($rightAt)
            ? $leftAt->toIso8601String()
            : $rightAt->toIso8601String();
    }
}

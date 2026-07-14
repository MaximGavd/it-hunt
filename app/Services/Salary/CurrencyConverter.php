<?php

namespace App\Services\Salary;

/**
 * Converts salary amounts between currencies (spec FR-112).
 *
 * The exchange rate is injected by the caller (resolved from `exchange_rates` at view time);
 * this class performs no I/O so it stays pure and testable. The original amount/currency remain
 * the authoritative value — conversion is a display-time computation.
 *
 * Amounts are integer minor units of the currency's major unit is NOT assumed here; callers pass
 * whole-unit amounts (e.g. 45000 MDL) and receive whole-unit converted amounts, already rounded
 * for display via {@see SalaryFormatter}.
 */
class CurrencyConverter
{
    /**
     * Convert a single amount and round it for display.
     */
    public static function convert(int $amount, float $rate): int
    {
        return SalaryFormatter::roundDisplay((int) round($amount * $rate));
    }

    /**
     * Convert a salary range, rounding each bound independently and preserving order (FR-115).
     *
     * @return array{min:int,max:int,single:bool}
     */
    public static function convertRange(int $min, int $max, float $rate): array
    {
        return SalaryFormatter::roundRange(
            (int) round($min * $rate),
            (int) round($max * $rate),
        );
    }
}

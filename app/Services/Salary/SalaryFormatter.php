<?php

namespace App\Services\Salary;

/**
 * The SINGLE source of truth for salary display rounding (design-system + spec FR-114).
 *
 * Rounding rule:
 *   1. If the value is divisible by 25, keep it unchanged.
 *   2. Otherwise, round to the nearest multiple of 50.
 *   3. Exact midpoints round upward.
 *
 * Note: a true non-÷25 midpoint of a 50-band is always 25 away from both bounds and is
 * therefore itself divisible by 25, so rule 1 catches it before rule 3 can apply. Rule 3
 * is implemented for completeness/robustness.
 */
class SalaryFormatter
{
    /**
     * Round a converted salary amount for display.
     */
    public static function roundDisplay(int $value): int
    {
        if ($value % 25 === 0) {
            return $value;
        }

        $lower = intdiv($value, 50) * 50;
        $upper = $lower + 50;

        $distToLower = $value - $lower;
        $distToUpper = $upper - $value;

        if ($distToUpper < $distToLower) {
            return $upper;
        }

        if ($distToLower < $distToUpper) {
            return $lower;
        }

        // Exact midpoint → round up.
        return $upper;
    }

    /**
     * Round a salary range, preserving order and collapsing equal bounds (FR-115).
     *
     * @return array{min:int,max:int,single:bool}
     */
    public static function roundRange(int $min, int $max): array
    {
        $roundedMin = self::roundDisplay($min);
        $roundedMax = self::roundDisplay($max);

        // Never allow the rounded minimum to exceed the rounded maximum.
        if ($roundedMin > $roundedMax) {
            $roundedMin = $roundedMax;
        }

        return [
            'min' => $roundedMin,
            'max' => $roundedMax,
            'single' => $roundedMin === $roundedMax,
        ];
    }
}

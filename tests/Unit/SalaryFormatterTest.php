<?php

namespace Tests\Unit;

use App\Services\Salary\SalaryFormatter;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class SalaryFormatterTest extends TestCase
{
    /**
     * The six documented rounding examples from the spec (SC-102).
     *
     * @return array<string, array{int, int}>
     */
    public static function roundingExamples(): array
    {
        return [
            '2320 -> 2300 (nearest 50, down)' => [2320, 2300],
            '2340 -> 2350 (nearest 50, up)'   => [2340, 2350],
            '2325 -> 2325 (divisible by 25)'  => [2325, 2325],
            '2350 -> 2350 (divisible by 25)'  => [2350, 2350],
            '2370 -> 2350 (nearest 50, down)' => [2370, 2350],
            '2380 -> 2400 (nearest 50, up)'   => [2380, 2400],
        ];
    }

    #[DataProvider('roundingExamples')]
    public function test_round_display_matches_spec_examples(int $input, int $expected): void
    {
        $this->assertSame($expected, SalaryFormatter::roundDisplay($input));
    }

    public function test_values_divisible_by_25_are_kept(): void
    {
        foreach ([1000, 1025, 1050, 1075, 2325] as $value) {
            $this->assertSame($value, SalaryFormatter::roundDisplay($value));
        }
    }

    public function test_range_preserves_order_and_rounds_bounds_independently(): void
    {
        // 40,000-45,000 MDL converted to ~2312-2470 EUR example.
        $result = SalaryFormatter::roundRange(2312, 2470);

        $this->assertSame(2300, $result['min']);
        $this->assertSame(2450, $result['max']);
        $this->assertFalse($result['single']);
        $this->assertLessThanOrEqual($result['max'], $result['min']);
    }

    public function test_equal_rounded_bounds_collapse_to_single(): void
    {
        $result = SalaryFormatter::roundRange(2310, 2340); // both round to 2300 / 2350?

        // 2310 -> 2300, 2340 -> 2350: not single. Use a case that truly collapses:
        $collapsed = SalaryFormatter::roundRange(2312, 2318); // both -> 2300
        $this->assertTrue($collapsed['single']);
        $this->assertSame($collapsed['min'], $collapsed['max']);

        // sanity: the first range is not single
        $this->assertFalse($result['single']);
    }

    public function test_rounded_min_never_exceeds_rounded_max(): void
    {
        $result = SalaryFormatter::roundRange(2349, 2351); // 2349->2350, 2351->2350
        $this->assertLessThanOrEqual($result['max'], $result['min']);
        $this->assertTrue($result['single']);
    }
}

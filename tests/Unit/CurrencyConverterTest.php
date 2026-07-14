<?php

namespace Tests\Unit;

use App\Services\Salary\CurrencyConverter;
use PHPUnit\Framework\TestCase;

class CurrencyConverterTest extends TestCase
{
    public function test_converts_and_rounds_single_amount(): void
    {
        // 45,000 MDL * 0.0512 = 2304 -> rounded to 2300 (nearest 50).
        $this->assertSame(2300, CurrencyConverter::convert(45000, 0.0512));
    }

    public function test_converts_range_and_preserves_order(): void
    {
        // 40,000-45,000 MDL at 0.0512 => 2048 -> 2050, 2304 -> 2300.
        $result = CurrencyConverter::convertRange(40000, 45000, 0.0512);

        $this->assertSame(2050, $result['min']);
        $this->assertSame(2300, $result['max']);
        $this->assertLessThanOrEqual($result['max'], $result['min']);
        $this->assertFalse($result['single']);
    }

    public function test_identity_rate_is_stable(): void
    {
        $this->assertSame(2350, CurrencyConverter::convert(2350, 1.0));
    }
}

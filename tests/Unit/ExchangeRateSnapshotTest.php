<?php

namespace Tests\Unit;

use App\Models\ExchangeRate;
use App\Services\Salary\ExchangeRateSnapshot;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExchangeRateSnapshotTest extends TestCase
{
    use RefreshDatabase;

    public function test_empty_table_only_exposes_identity_pairs(): void
    {
        $snapshot = app(ExchangeRateSnapshot::class)->toArray();

        $this->assertSame(1.0, $snapshot['EUR_EUR']['rate']);
        $this->assertSame('identity', $snapshot['EUR_EUR']['source']);
        $this->assertSame(1.0, $snapshot['USD_USD']['rate']);
        $this->assertSame(1.0, $snapshot['MDL_MDL']['rate']);
        $this->assertArrayNotHasKey('EUR_USD', $snapshot);
        $this->assertArrayNotHasKey('USD_MDL', $snapshot);
    }

    public function test_uses_latest_row_per_pair_and_derives_cross_rates_via_eur(): void
    {
        $older = now()->subHours(2);
        $newer = now()->subHour();

        ExchangeRate::create([
            'base_currency' => 'EUR',
            'quote_currency' => 'USD',
            'rate' => 1.10,
            'source' => 'stale',
            'fetched_at' => $older,
        ]);
        ExchangeRate::create([
            'base_currency' => 'EUR',
            'quote_currency' => 'USD',
            'rate' => 1.16,
            'source' => 'exchangerate-api.com',
            'fetched_at' => $newer,
        ]);
        ExchangeRate::create([
            'base_currency' => 'EUR',
            'quote_currency' => 'MDL',
            'rate' => 19.5,
            'source' => 'exchangerate-api.com',
            'fetched_at' => $newer,
        ]);

        $snapshot = app(ExchangeRateSnapshot::class)->toArray();

        $this->assertEqualsWithDelta(1.16, $snapshot['EUR_USD']['rate'], 0.0000001);
        $this->assertSame('exchangerate-api.com', $snapshot['EUR_USD']['source']);
        $this->assertSame($newer->toIso8601String(), $snapshot['EUR_USD']['as_of']);

        $this->assertEqualsWithDelta(1 / 1.16, $snapshot['USD_EUR']['rate'], 0.0000001);
        $this->assertSame('exchangerate-api.com', $snapshot['USD_EUR']['source']);

        $this->assertEqualsWithDelta(19.5 / 1.16, $snapshot['USD_MDL']['rate'], 0.0000001);
        $this->assertSame('eur-pivot', $snapshot['USD_MDL']['source']);
        $this->assertSame($newer->toIso8601String(), $snapshot['USD_MDL']['as_of']);

        $this->assertEqualsWithDelta(1.16 / 19.5, $snapshot['MDL_USD']['rate'], 0.0000001);
        $this->assertSame('eur-pivot', $snapshot['MDL_USD']['source']);
    }
}

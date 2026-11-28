<?php

namespace Tests\Feature;

use App\Models\ExchangeRate;
use App\Services\Salary\RefreshExchangeRates;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class RefreshExchangeRatesTest extends TestCase
{
    use RefreshDatabase;

    public function test_job_persists_eur_pivot_pairs_from_provider(): void
    {
        Http::preventStrayRequests();
        Http::fake([
            'https://open.er-api.com/v6/latest/EUR' => Http::response([
                'result' => 'success',
                'provider' => 'https://www.exchangerate-api.com',
                'rates' => [
                    'EUR' => 1,
                    'USD' => 1.16,
                    'MDL' => 19.5,
                ],
            ]),
        ]);

        (new RefreshExchangeRates)->handle();

        $this->assertSame(2, ExchangeRate::count());
        $usd = ExchangeRate::query()->where('quote_currency', 'USD')->first();
        $mdl = ExchangeRate::query()->where('quote_currency', 'MDL')->first();

        $this->assertSame('EUR', $usd->base_currency);
        $this->assertEqualsWithDelta(1.16, (float) $usd->rate, 0.0000001);
        $this->assertSame('www.exchangerate-api.com', $usd->source);
        $this->assertSame('EUR', $mdl->base_currency);
        $this->assertEqualsWithDelta(19.5, (float) $mdl->rate, 0.0000001);
        $this->assertNotNull($usd->fetched_at);
    }

    public function test_job_skips_fetch_when_pairs_are_within_ttl(): void
    {
        Http::preventStrayRequests();
        Http::fake();

        $fetchedAt = now()->subMinutes(10);
        ExchangeRate::create([
            'base_currency' => 'EUR',
            'quote_currency' => 'USD',
            'rate' => 1.1,
            'source' => 'cached',
            'fetched_at' => $fetchedAt,
        ]);
        ExchangeRate::create([
            'base_currency' => 'EUR',
            'quote_currency' => 'MDL',
            'rate' => 19.0,
            'source' => 'cached',
            'fetched_at' => $fetchedAt,
        ]);

        (new RefreshExchangeRates)->handle();

        Http::assertNothingSent();
        $this->assertSame(2, ExchangeRate::count());
    }

    public function test_refresh_job_is_scheduled_hourly(): void
    {
        $scheduled = collect(app(Schedule::class)->events())
            ->contains(function ($event) {
                $haystack = implode(' ', array_filter([
                    $event->description ?? null,
                    $event->command ?? null,
                    $event->expression ?? null,
                ]));

                return str_contains($haystack, RefreshExchangeRates::class)
                    && ($event->expression === '0 * * * *');
            });

        $this->assertTrue($scheduled);
    }
}

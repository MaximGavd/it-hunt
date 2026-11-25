<?php

namespace App\Services\Salary;

use App\Models\ExchangeRate;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

/**
 * Persists the latest provider quotes into exchange_rates (FR-113, FR-311).
 *
 * Does not write converted vacancy amounts (FR-312). Skips a fetch when every
 * required pivot pair already has a row newer than config('currency.cache_ttl').
 */
class RefreshExchangeRates implements ShouldQueue
{
    use Queueable;

    public function handle(): void
    {
        if ($this->snapshotIsFresh()) {
            return;
        }

        /** @var object{fetch: callable(): array} $provider */
        $provider = app(config('currency.provider'));
        $quotes = $provider->fetch();
        $fetchedAt = now();

        foreach ($quotes as $quote) {
            ExchangeRate::query()->firstOrCreate(
                [
                    'base_currency' => $quote['base'],
                    'quote_currency' => $quote['quote'],
                    'fetched_at' => $fetchedAt,
                ],
                [
                    'rate' => $quote['rate'],
                    'source' => $quote['source'],
                ],
            );
        }

        Log::info('RefreshExchangeRates stored pairs', [
            'count' => count($quotes),
            'fetched_at' => $fetchedAt->toIso8601String(),
        ]);
    }

    private function snapshotIsFresh(): bool
    {
        $supported = config('currency.supported', ['MDL', 'EUR', 'USD']);
        $pivot = strtoupper((string) config('currency.pivot', 'EUR'));
        $ttl = (int) config('currency.cache_ttl', 3600);
        $cutoff = now()->subSeconds($ttl);

        foreach ($supported as $code) {
            $quote = strtoupper((string) $code);
            if ($quote === $pivot) {
                continue;
            }

            $latest = ExchangeRate::query()
                ->where('base_currency', $pivot)
                ->where('quote_currency', $quote)
                ->orderByDesc('fetched_at')
                ->first();

            if ($latest === null || $latest->fetched_at === null || $latest->fetched_at->lt($cutoff)) {
                return false;
            }
        }

        return true;
    }
}

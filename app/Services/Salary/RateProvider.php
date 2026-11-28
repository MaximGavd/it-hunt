<?php

namespace App\Services\Salary;

use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Fetches EUR-based market rates for supported display currencies (FR-113).
 *
 * Swappable via config('currency.provider'); the scheduled refresh job resolves
 * whatever class is named there as long as it exposes fetch().
 *
 * @phpstan-type RateQuote array{base: string, quote: string, rate: float, source: string}
 */
class RateProvider
{
    /**
     * @return list<RateQuote>
     */
    public function fetch(): array
    {
        $supported = config('currency.supported', ['MDL', 'EUR', 'USD']);
        $pivot = strtoupper((string) config('currency.pivot', 'EUR'));
        $endpoint = (string) config('currency.endpoint');

        $response = Http::timeout(10)->acceptJson()->get($endpoint);

        if (! $response->successful()) {
            throw new RuntimeException('Exchange-rate provider HTTP '.$response->status());
        }

        $payload = $response->json();
        $rates = is_array($payload['rates'] ?? null) ? $payload['rates'] : [];
        $source = $this->sourceIdentifier($payload, $endpoint);

        $quotes = [];
        foreach ($supported as $code) {
            $quote = strtoupper((string) $code);
            if ($quote === $pivot) {
                continue;
            }

            if (! isset($rates[$quote]) || ! is_numeric($rates[$quote]) || (float) $rates[$quote] <= 0) {
                throw new RuntimeException("Exchange-rate provider missing {$pivot}_{$quote}");
            }

            $quotes[] = [
                'base' => $pivot,
                'quote' => $quote,
                'rate' => (float) $rates[$quote],
                'source' => $source,
            ];
        }

        return $quotes;
    }

    private function sourceIdentifier(array $payload, string $endpoint): string
    {
        $provider = $payload['provider'] ?? null;
        if (is_string($provider) && $provider !== '') {
            $host = parse_url($provider, PHP_URL_HOST);

            return is_string($host) && $host !== '' ? $host : $provider;
        }

        $host = parse_url($endpoint, PHP_URL_HOST);

        return is_string($host) && $host !== '' ? $host : 'rate-provider';
    }
}

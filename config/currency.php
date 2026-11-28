<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Supported display currencies
    |--------------------------------------------------------------------------
    |
    | Talent display currency is limited to these ISO codes (MDL/EUR/USD).
    | Amounts in the current schema are whole major units; migrating to minor
    | units is a separate change.
    |
    */

    'supported' => ['MDL', 'EUR', 'USD'],

    /*
    |--------------------------------------------------------------------------
    | Exchange-rate cache TTL
    |--------------------------------------------------------------------------
    |
    | How long a fetched rate snapshot may be reused before the scheduled
    | refresh (RefreshExchangeRates) should treat it as stale. Defaults to
    | one hour, matching the 002 candidate cadence.
    |
    */

    'cache_ttl' => (int) env('CURRENCY_CACHE_TTL', 3600),

    /*
    |--------------------------------------------------------------------------
    | Rate provider
    |--------------------------------------------------------------------------
    |
    | Swappable class behind the RateProvider contract used by rate ingestion
    | (Phase 2). The class itself is implemented with RefreshExchangeRates;
    | this key only names it so the job can resolve the adapter from config.
    |
    */

    'provider' => env('CURRENCY_RATE_PROVIDER', App\Services\Salary\RateProvider::class),

    /*
    |--------------------------------------------------------------------------
    | Provider endpoint and pivot
    |--------------------------------------------------------------------------
    |
    | RateProvider fetches JSON `{ "rates": { "USD": n, "MDL": n } }` against
    | this EUR-based URL. Cross-rates for missing pairs are derived via the
    | pivot at snapshot time (research.md).
    |
    */

    'endpoint' => env('CURRENCY_RATE_ENDPOINT', 'https://open.er-api.com/v6/latest/EUR'),

    'pivot' => env('CURRENCY_PIVOT', 'EUR'),

];

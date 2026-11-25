<?php

namespace App\Providers;

use App\Http\Controllers\SettingsController;
use App\Http\Middleware\SetLocale;
use App\Models\Company;
use App\Models\Vacancy;
use App\Services\Ai\AiMatchingService;
use App\Services\Ai\FallbackMatcher;
use App\Services\Salary\ExchangeRateSnapshot;
use App\Services\Translation\AnthropicTranslationProvider;
use App\Services\Translation\ContentTranslator;
use App\Services\Translation\Glossary;
use App\Services\Translation\NullTranslationProvider;
use App\Services\Translation\TranslationProvider;
use Illuminate\Cache\RateLimiter;
use Illuminate\Contracts\Cache\Repository as CacheRepository;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;
use Inertia\Directive as InertiaDirective;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // AI matching layer: real providers are registered here as they are added;
        // with AI disabled/unconfigured we bind the deterministic fallback (FR-046).
        $this->app->bind(AiMatchingService::class, function () {
            // config('ai.enabled') gates future providers; fallback is the default.
            return new FallbackMatcher;
        });

        // Machine translation (spec 005, research.md §6): an optional
        // enhancement, off by default. Only an explicit driver name selects a
        // real provider; anything else, including "null", reports unavailable
        // and callers keep the original text (NFR-403).
        $this->app->bind(TranslationProvider::class, function () {
            return match (config('translation.driver')) {
                'anthropic' => AnthropicTranslationProvider::fromConfig(),
                default => new NullTranslationProvider,
            };
        });

        // The single owner of cache lookup, staleness, masking, budget and
        // fallback for page-view translation (plan.md Structure Decision).
        // Not a singleton: it resolves the bound provider per use.
        $this->app->bind(ContentTranslator::class, fn ($app) => new ContentTranslator(
            $app->make(TranslationProvider::class),
            $app->make(RateLimiter::class),
            $app->make(CacheRepository::class),
            Glossary::fromConfig(),
        ));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Stable aliases for content_translations.translatable_type (data-model.md).
        // Not enforced: no other model in the app is polymorphic, and enforcing
        // would turn any future morph into an exception.
        Relation::morphMap([
            'vacancy' => Vacancy::class,
            'company' => Company::class,
        ]);

        // First-load `data-page`: write Unicode as-is, like Inertia's JSON
        // responses (HandleInertiaRequests::handle), so a Cyrillic catalogue
        // is not inflated by six-byte \uXXXX escapes (NFR-400, SC-408). The
        // vendor directive is reused, so server-side rendering is untouched;
        // TranslationsPayloadSizeTest fails if its template ever changes.
        Blade::directive('inertia', fn (string $expression = ''): string => str_replace(
            'json_encode($page)',
            'json_encode($page, JSON_UNESCAPED_UNICODE)',
            InertiaDirective::compile($expression),
        ));

        Inertia::share([
            // Single source of truth for the settings popup AND footer
            // (header-footer-spec §3): session → 1-year cookie → defaults.
            'settings' => function () {
                $request = request();

                $currency = session('currency', $request->cookie('settings_currency'));

                return [
                    // Same rule SetLocale applies, so `locale === settings.language` (spec 005).
                    'language' => SetLocale::resolve($request),
                    'currency' => in_array($currency, SettingsController::CURRENCIES, true) ? $currency : 'EUR',
                ];
            },
            // Latest stored pair per BASE_QUOTE at request time; EUR pivot fills gaps (FR-311, FR-313).
            'exchangeRates' => fn () => app(ExchangeRateSnapshot::class)->toArray(),
        ]);
    }
}

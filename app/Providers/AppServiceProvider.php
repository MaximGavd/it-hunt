<?php

namespace App\Providers;

use App\Services\Ai\AiMatchingService;
use App\Services\Ai\FallbackMatcher;
use Illuminate\Support\ServiceProvider;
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
            return new FallbackMatcher();
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Inertia::share([
            'settings' => function () {
                return [
                    'language' => session('language'),
                    'currency' => session('currency'),
                ];
            },
        ]);
    }
}

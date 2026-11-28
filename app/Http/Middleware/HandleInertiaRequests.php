<?php

namespace App\Http\Middleware;

use App\Services\Profile\ProfileStrength;
use Closure;
use Illuminate\Foundation\Inspiring;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Tighten\Ziggy\Ziggy;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Inertia's JSON responses (visits, live switches, deferred follow-ups)
     * write Unicode as-is. PHP's default escapes every non-ASCII character as
     * a six-byte `\uXXXX`, which would more than double a Cyrillic catalogue
     * against the 30 KB budget (NFR-400, SC-408). The first-load `data-page`
     * attribute gets the same flag from `InertiaPageDirective`.
     *
     * @param  Closure(Request): \Symfony\Component\HttpFoundation\Response  $next
     */
    public function handle(Request $request, Closure $next)
    {
        $response = parent::handle($request, $next);

        if ($response instanceof JsonResponse && $request->header('X-Inertia')) {
            $response->setEncodingOptions($response->getEncodingOptions() | JSON_UNESCAPED_UNICODE);
        }

        return $response;
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $request->user(),
            ],
            'ziggy' => fn (): array => [
                ...(new Ziggy)->toArray(),
                'location' => $request->url(),
            ],
            // Candidates only; the sidebar card renders when this is a number (spec 016 T005).
            'profileStrength' => fn (): ?int => $request->user()?->role === 'candidate'
                ? ProfileStrength::percent($request->user()->candidateProfile)
                : null,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
            ],
            // Active interface language, set by SetLocale (spec 005, FR-402).
            'locale' => fn (): string => app()->getLocale(),
            // Only the active language's JSON catalogue, read by t() (FR-410, NFR-400).
            'translations' => fn (): object => $this->translations(app()->getLocale()),
        ];
    }

    /**
     * The `lang/{locale}.json` map keyed by English source text. An object so
     * an empty catalogue (English) serializes as `{}`, never `[]`.
     */
    protected function translations(string $locale): object
    {
        return (object) app('translator')->getLoader()->load($locale, '*', '*');
    }
}

<?php

namespace App\Http\Middleware;

use App\Http\Controllers\SettingsController;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

/**
 * Applies the visitor's interface language to the request (spec 005, FR-402,
 * research.md §3): session → `settings_language` cookie → `en`, accepting only
 * SettingsController::LANGUAGES. URLs never carry the language.
 *
 * Runs in the web group after EncryptCookies and StartSession, so the queued
 * (encrypted) cookie is readable and the session is started; the shared
 * `settings.language` prop and `<html lang>` both follow the value set here.
 */
class SetLocale
{
    public const DEFAULT = 'en';

    /**
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        App::setLocale(self::resolve($request));

        return $next($request);
    }

    /**
     * The single resolution rule for the active language, shared with the
     * `settings` Inertia prop so `locale === settings.language` always holds.
     */
    public static function resolve(Request $request): string
    {
        $candidates = [
            $request->hasSession() ? $request->session()->get('language') : null,
            $request->cookie('settings_language'),
        ];

        foreach ($candidates as $language) {
            if (is_string($language) && in_array($language, SettingsController::LANGUAGES, true)) {
                return $language;
            }
        }

        return self::DEFAULT;
    }
}

<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * Language/currency preference (header-footer-spec §2.2/§3, decision Q7):
 * stored in the server session (shared to every page via Inertia — the single
 * source of truth for popup AND footer) plus a 1-year cookie so the choice
 * survives across browser sessions.
 */
class SettingsController extends Controller
{
    public const LANGUAGES = ['en', 'ro', 'ru'];

    public const CURRENCIES = ['EUR', 'USD', 'MDL'];

    private const COOKIE_MINUTES = 60 * 24 * 365; // 1 year

    public function popup(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'group' => ['required', 'in:language,currency'],
            'value' => ['required', 'string', 'max:10'],
        ]);

        $allowed = $validated['group'] === 'language' ? self::LANGUAGES : self::CURRENCIES;

        if (! in_array($validated['value'], $allowed, true)) {
            return back()->withErrors(['value' => 'Unsupported '.$validated['group'].' option.']);
        }

        session([$validated['group'] => $validated['value']]);
        cookie()->queue('settings_'.$validated['group'], $validated['value'], self::COOKIE_MINUTES);

        // A signed-in user's language is also kept on the account: it is the language of every
        // email and notification sent to them, where no session exists (FR-450). Not mass-assigned.
        if ($validated['group'] === 'language' && $request->user() !== null) {
            $request->user()->forceFill(['locale' => $validated['value']])->save();
        }

        return back();
    }
}

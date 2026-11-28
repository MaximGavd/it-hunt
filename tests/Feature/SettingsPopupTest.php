<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * header-footer-spec §2.2/§3: language/currency selection persists (session +
 * 1-year cookie), shared to every page as the single source of truth with
 * English/EUR defaults.
 */
class SettingsPopupTest extends TestCase
{
    use RefreshDatabase;

    public function test_defaults_are_english_and_eur(): void
    {
        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('settings.language', 'en')
            ->where('settings.currency', 'EUR')
        );
    }

    public function test_selection_is_stored_in_session_and_cookie(): void
    {
        $response = $this->from('/')->post('/settings/popup', ['group' => 'language', 'value' => 'ro']);

        $response->assertRedirect('/')->assertSessionHasNoErrors();
        $response->assertCookie('settings_language', 'ro');
        $this->assertSame('ro', session('language'));

        $this->post('/settings/popup', ['group' => 'currency', 'value' => 'MDL'])
            ->assertCookie('settings_currency', 'MDL');

        // Footer/popup read the same shared prop — updated without reload.
        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('settings.language', 'ro')
            ->where('settings.currency', 'MDL')
        );
    }

    public function test_invalid_values_are_rejected(): void
    {
        $this->post('/settings/popup', ['group' => 'language', 'value' => 'xx'])
            ->assertSessionHasErrors('value');

        $this->post('/settings/popup', ['group' => 'hacker', 'value' => 'EUR'])
            ->assertSessionHasErrors('group');
    }

    public function test_legacy_or_tampered_session_values_fall_back_to_defaults(): void
    {
        // Old implementation stored display titles like "(€) Euro" — must sanitize.
        $this->withSession(['language' => 'English', 'currency' => '(€) Euro'])
            ->get('/')
            ->assertInertia(fn (Assert $page) => $page
                ->where('settings.language', 'en')
                ->where('settings.currency', 'EUR')
            );
    }
}

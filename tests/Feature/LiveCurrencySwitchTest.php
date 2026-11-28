<?php

namespace Tests\Feature;

use App\Models\ExchangeRate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Phase 3 US1: live currency switch on job search (FR-300, FR-302, FR-303, SC-300).
 *
 * Client recomputation is exercised in the browser (footer POST keeps
 * preserveScroll + preserveState). PHPUnit locks the Inertia contract those
 * visits depend on.
 */
class LiveCurrencySwitchTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_guest_currency_post_preserves_search_and_updates_shared_settings(): void
    {
        $this->from('/jobs')
            ->post('/settings/popup', ['group' => 'currency', 'value' => 'USD'])
            ->assertRedirect('/jobs')
            ->assertSessionHasNoErrors()
            ->assertCookie('settings_currency', 'USD');

        $this->get('/jobs')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->where('settings.currency', 'USD')
        );
    }

    public function test_authenticated_talent_currency_post_updates_shared_settings(): void
    {
        $talent = $this->makeCandidate();

        $this->actingAs($talent)
            ->from('/jobs')
            ->post('/settings/popup', ['group' => 'currency', 'value' => 'MDL'])
            ->assertRedirect('/jobs')
            ->assertSessionHasNoErrors();

        $this->actingAs($talent)
            ->get('/jobs')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('search')
                ->where('settings.currency', 'MDL')
            );
    }

    /**
     * SC-300 browser checklist (Dusk optional — not installed):
     *
     * 1. Open /jobs with at least two vacancies in different published currencies.
     * 2. Note every visible result-card salary line.
     * 3. Change footer currency (EUR → USD).
     * 4. Every visible card salary updates with no navigation or full reload.
     * 5. Scroll offset stays within 5px of the pre-change offset (SC-304).
     *
     * This test encodes the server contract those steps require: originals and
     * the rate snapshot remain on the page after the currency POST, display
     * amounts are not pre-converted, and settings.currency updates so the
     * client can recompute labels.
     */
    public function test_search_salaries_keep_originals_so_client_can_react_to_currency(): void
    {
        $this->seedRates();
        $company = $this->makeCompany();
        $this->makeVacancy($company, [
            'title' => 'Frontend Engineer',
            'salary_min' => 40000,
            'salary_max' => 45000,
            'currency' => 'MDL',
        ]);
        $this->makeVacancy($company, [
            'title' => 'JavaScript Engineer',
            'salary_min' => 2000,
            'salary_max' => 3500,
            'currency' => 'EUR',
            'required_skills' => ['JavaScript'],
            'technologies' => ['React'],
        ]);

        $before = $this->get('/jobs?q=React');
        $before->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->where('settings.currency', 'EUR')
            ->has('results', 2)
            ->has('exchangeRates.EUR_USD')
            ->has('exchangeRates.MDL_USD')
            ->missing('results.0.salary.display')
            ->missing('results.1.salary.display')
        );

        $originalsByTitle = collect($before->inertiaPage()['props']['results'])
            ->mapWithKeys(fn (array $row) => [$row['title'] => $row['salary']['original']])
            ->all();

        $this->assertSame([
            'min' => 40000,
            'max' => 45000,
            'currency' => 'MDL',
        ], $originalsByTitle['Frontend Engineer']);
        $this->assertSame([
            'min' => 2000,
            'max' => 3500,
            'currency' => 'EUR',
        ], $originalsByTitle['JavaScript Engineer']);

        $this->from('/jobs?q=React')
            ->post('/settings/popup', ['group' => 'currency', 'value' => 'USD'])
            ->assertRedirect('/jobs?q=React');

        $after = $this->get('/jobs?q=React');
        $after->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->where('settings.currency', 'USD')
            ->has('exchangeRates.EUR_USD')
            ->has('exchangeRates.MDL_USD')
            ->missing('results.0.salary.display')
            ->missing('results.1.salary.display')
        );

        $afterOriginalsByTitle = collect($after->inertiaPage()['props']['results'])
            ->mapWithKeys(fn (array $row) => [$row['title'] => $row['salary']['original']])
            ->all();

        $this->assertSame($originalsByTitle, $afterOriginalsByTitle);
    }

    public function test_currency_post_redirects_back_to_search_referer(): void
    {
        $this->from('/jobs?q=React')
            ->post('/settings/popup', ['group' => 'currency', 'value' => 'USD'])
            ->assertRedirect('/jobs?q=React')
            ->assertSessionHasNoErrors();
    }

    private function seedRates(): void
    {
        $fetchedAt = now()->subMinutes(5);

        ExchangeRate::create([
            'base_currency' => 'EUR',
            'quote_currency' => 'USD',
            'rate' => 1.16,
            'source' => 'exchangerate-api.com',
            'fetched_at' => $fetchedAt,
        ]);
        ExchangeRate::create([
            'base_currency' => 'EUR',
            'quote_currency' => 'MDL',
            'rate' => 19.5,
            'source' => 'exchangerate-api.com',
            'fetched_at' => $fetchedAt,
        ]);
    }
}

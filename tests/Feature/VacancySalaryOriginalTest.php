<?php

namespace Tests\Feature;

use App\Models\ExchangeRate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Phase 2 foundation: salary.original on Talent search/detail and shared
 * exchangeRates snapshot (FR-310, FR-311, FR-313). Does not cover live switch.
 */
class VacancySalaryOriginalTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_search_results_emit_salary_original_without_display(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, [
            'title' => 'Frontend Engineer',
            'salary_min' => 40000,
            'salary_max' => 45000,
            'currency' => 'MDL',
        ]);

        $response = $this->get('/jobs?q=React');

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->where('results.0.salary.original.min', 40000)
            ->where('results.0.salary.original.max', 45000)
            ->where('results.0.salary.original.currency', 'MDL')
            ->missing('results.0.salary.display')
            ->missing('results.0.salary.original.period')
        );
    }

    public function test_vacancy_show_emits_salary_original_without_display(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, [
            'salary_min' => 2000,
            'salary_max' => 3200,
            'currency' => 'EUR',
        ]);

        $response = $this->get('/jobs/'.$vacancy->slug);

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('vacancy')
            ->where('vacancy.salary.original.min', 2000)
            ->where('vacancy.salary.original.max', 3200)
            ->where('vacancy.salary.original.currency', 'EUR')
            ->missing('vacancy.salary.display')
            ->missing('vacancy.salary.original.period')
        );

        $this->assertSame(2000, $vacancy->fresh()->salary_min);
        $this->assertSame(3200, $vacancy->fresh()->salary_max);
        $this->assertSame('EUR', $vacancy->fresh()->currency);
    }

    public function test_search_omits_salary_block_when_vacancy_has_no_amounts(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, [
            'salary_min' => null,
            'salary_max' => null,
        ]);

        $this->get('/jobs')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('results.0.salary', null)
        );
    }

    public function test_shared_exchange_rates_include_rate_as_of_and_source(): void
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

        $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('exchangeRates.EUR_USD.rate', 1.16)
            ->where('exchangeRates.EUR_USD.source', 'exchangerate-api.com')
            ->where('exchangeRates.EUR_USD.as_of', $fetchedAt->toIso8601String())
            ->where('exchangeRates.USD_MDL.source', 'eur-pivot')
            ->where('exchangeRates.EUR_EUR.rate', 1)
            ->where('exchangeRates.EUR_EUR.source', 'identity')
        );
    }
}

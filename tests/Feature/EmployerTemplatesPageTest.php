<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 023 T001: the templates page lists the four templates and knows the company name for the live preview.
 */
class EmployerTemplatesPageTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_page_carries_four_templates_and_the_company_name(): void
    {
        $company = $this->makeCompany(verified: true);
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->get('/employer/templates')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('employer/templates')
            ->where('hasCompany', true)
            ->where('companyName', 'Acme')
            ->has('templates', 4)
            ->has('templates.0', fn (Assert $row) => $row->hasAll(['id', 'type', 'subject', 'body', 'is_default']))
        );
    }

    public function test_without_a_company_the_page_has_no_templates_and_no_name(): void
    {
        $hr = User::factory()->create(['role' => 'hr']);

        $this->actingAs($hr)->get('/employer/templates')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('hasCompany', false)
            ->where('companyName', null)
            ->where('templates', [])
        );
    }
}

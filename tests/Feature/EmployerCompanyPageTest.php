<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 022 T002: the company page carries `verified_at` for the verification timeline.
 */
class EmployerCompanyPageTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_verified_company_exposes_verified_at(): void
    {
        $company = $this->makeCompany(verified: true);
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->get('/employer/company')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('employer/company')
            ->where('company.verification_status', 'verified')
            ->where('company.verified_at', $company->fresh()->verified_at->toIso8601String())
            ->where('company.name', 'Acme')
        );
    }

    public function test_pending_company_has_no_verified_at(): void
    {
        $company = $this->makeCompany(verified: false);
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->get('/employer/company')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('company.verification_status', 'pending')
            ->where('company.verified_at', null)
        );
    }

    public function test_update_keeps_the_contract_and_does_not_touch_verification(): void
    {
        $company = $this->makeCompany(verified: true);
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->post('/employer/company', [
            'name' => 'Acme Renamed',
            'description' => 'We build things.',
            'size' => '11-50',
            'website' => 'https://acme.test',
            'mail' => 'hr@acme.test',
            'tel' => '+373 600 00000',
            'verification_status' => 'rejected',
            'verified_at' => null,
        ])->assertRedirect();

        $company->refresh();
        $this->assertSame('Acme Renamed', $company->name);
        $this->assertSame('verified', $company->verification_status);
        $this->assertNotNull($company->verified_at);
    }
}

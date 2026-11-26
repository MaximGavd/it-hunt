<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 022 T004: logo upload on the public disk (png, jpg or webp, at most 2 MB),
 * replaceable only by a member of the company.
 */
class EmployerCompanyLogoTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    public function test_member_uploads_a_logo_to_the_public_disk(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)
            ->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png', 200, 200)])
            ->assertRedirect();

        $path = $company->fresh()->logo_path;
        $this->assertNotNull($path);
        Storage::disk('public')->assertExists($path);
    }

    public function test_accepts_jpg_and_webp(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        foreach (['logo.jpg', 'logo.webp'] as $name) {
            $this->actingAs($hr)
                ->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image($name, 100, 100)])
                ->assertSessionHasNoErrors();
        }
    }

    public function test_replacing_the_logo_removes_the_old_file(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image('a.png')]);
        $old = $company->fresh()->logo_path;

        $this->actingAs($hr)->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image('b.png')]);

        $new = $company->fresh()->logo_path;
        $this->assertNotSame($old, $new);
        Storage::disk('public')->assertMissing($old);
        Storage::disk('public')->assertExists($new);
    }

    public function test_rejects_a_wrong_file_type(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        foreach ([
            UploadedFile::fake()->create('logo.pdf', 10, 'application/pdf'),
            UploadedFile::fake()->create('logo.gif', 10, 'image/gif'),
            UploadedFile::fake()->create('logo.svg', 10, 'image/svg+xml'),
        ] as $file) {
            $this->actingAs($hr)
                ->post("/employer/company/{$company->id}/logo", ['logo' => $file])
                ->assertSessionHasErrors('logo');
        }

        $this->assertNull($company->fresh()->logo_path);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_rejects_a_file_over_two_megabytes(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)
            ->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image('big.png')->size(2049)])
            ->assertSessionHasErrors('logo');

        $this->assertNull($company->fresh()->logo_path);
    }

    public function test_accepts_a_file_of_exactly_two_megabytes(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)
            ->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image('edge.png')->size(2048)])
            ->assertSessionHasNoErrors();

        $this->assertNotNull($company->fresh()->logo_path);
    }

    public function test_requires_a_file(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)
            ->post("/employer/company/{$company->id}/logo", [])
            ->assertSessionHasErrors('logo');
    }

    public function test_a_user_from_another_company_cannot_replace_the_logo(): void
    {
        $company = $this->makeCompany(name: 'Acme');
        $other = $this->makeCompany(name: 'Other');
        $intruder = $this->makeHr($other);

        $this->actingAs($intruder)
            ->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png')])
            ->assertForbidden();

        $this->assertNull($company->fresh()->logo_path);
        $this->assertNull($other->fresh()->logo_path);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_a_candidate_cannot_upload(): void
    {
        $company = $this->makeCompany();
        $candidate = \App\Models\User::factory()->create(['role' => 'candidate']);

        $this->actingAs($candidate)
            ->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png')])
            ->assertForbidden();

        $this->assertNull($company->fresh()->logo_path);
    }

    public function test_a_guest_is_sent_to_login(): void
    {
        $company = $this->makeCompany();

        $this->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png')])
            ->assertRedirect('/login');
    }

    public function test_company_page_exposes_the_logo_url(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->get('/employer/company')->assertInertia(fn (Assert $page) => $page
            ->where('company.logo_url', null)
        );

        $this->actingAs($hr)->post("/employer/company/{$company->id}/logo", ['logo' => UploadedFile::fake()->image('logo.png')]);

        $this->actingAs($hr)->get('/employer/company')->assertInertia(fn (Assert $page) => $page
            ->where('company.logo_url', Storage::disk('public')->url($company->fresh()->logo_path))
        );
    }

    public function test_the_company_form_cannot_set_the_logo_path(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->post('/employer/company', ['name' => 'Acme', 'logo_path' => 'evil/x.png']);

        $this->assertNull($company->fresh()->logo_path);
    }
}

<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    /**
     * @param  array<string, mixed>  $extra
     * @return array<string, mixed>
     */
    private function payload(array $extra = []): array
    {
        return array_merge([
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ], $extra);
    }

    public function test_registration_screen_can_be_rendered()
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register()
    {
        $response = $this->post('/register', $this->payload());

        $this->assertAuthenticated();
        $response->assertRedirect(route('candidate.profile', absolute: false));
    }

    public function test_candidate_role_is_stored_and_goes_to_the_profile_page()
    {
        $response = $this->post('/register', $this->payload(['role' => 'candidate']));

        $this->assertAuthenticated();
        $this->assertSame('candidate', User::where('email', 'test@example.com')->value('role'));
        $response->assertRedirect(route('candidate.profile', absolute: false));
    }

    public function test_missing_role_defaults_to_candidate()
    {
        $this->post('/register', $this->payload());

        $this->assertSame('candidate', User::where('email', 'test@example.com')->value('role'));
    }

    public function test_employer_role_is_stored_and_goes_to_the_company_page()
    {
        $response = $this->post('/register', $this->payload(['role' => 'employer']));

        $this->assertAuthenticated();
        $this->assertSame('employer', User::where('email', 'test@example.com')->value('role'));
        $response->assertRedirect(route('employer.company', absolute: false));
    }

    public function test_roles_outside_the_allow_list_are_rejected_and_create_no_user()
    {
        foreach (['admin', 'hr', 'moon', 'Employer', ['employer']] as $role) {
            $response = $this->post('/register', $this->payload(['role' => $role]));

            $response->assertSessionHasErrors('role');
            $this->assertGuest();
            $this->assertSame(0, User::count());
        }
    }

    public function test_no_public_registration_route_can_create_hr_or_admin()
    {
        foreach (['hr', 'admin'] as $role) {
            $this->post('/register', $this->payload(['email' => $role.'@example.com', 'role' => $role]));
        }

        $this->assertSame(0, User::whereIn('role', [User::ROLE_HR, User::ROLE_ADMIN])->count());
        $this->assertSame(0, User::count());
    }

    public function test_freshly_registered_employer_can_open_the_company_page_and_create_a_company()
    {
        $other = $this->makeCompany(name: 'Other Corp');

        $this->post('/register', $this->payload(['role' => 'employer']));
        $this->assertAuthenticated();

        $this->get('/employer/company')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('employer/company')
            ->where('company', null)
        );

        $this->post('/employer/company', ['name' => 'Fresh Co'])->assertRedirect();

        $user = User::where('email', 'test@example.com')->firstOrFail();
        $this->assertSame(1, $user->companies()->count());
        $this->assertSame('Fresh Co', $user->companies()->first()->name);
        $this->assertNotSame($other->id, $user->companies()->first()->id);

        $this->get('/employer/company')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('company.name', 'Fresh Co')
            ->where('company.verification_status', 'pending')
        );
    }
}

<?php

namespace Tests\Feature;

use App\Models\CandidateProfile;
use App\Models\Company;
use App\Models\User;
use App\Models\Application;
use App\Services\Profile\DiscoveryProfile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Database\QueryException;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;
use Tests\Concerns\BuildsHiringScenario;

class CandidateDiscoveryPreferencesTest extends TestCase
{
    use RefreshDatabase;
    use BuildsHiringScenario;

    public function test_new_and_existing_profiles_are_opted_out_by_default(): void
    {
        $user = User::factory()->create(['role' => 'candidate']);
        $profile = CandidateProfile::create(['user_id' => $user->id, 'skills' => ['React']]);

        $this->assertFalse($profile->fresh()->open_to_offers);
        $this->assertFalse(DiscoveryProfile::isAvailable($profile->fresh()));

        $this->actingAs($user)->get('/profile')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('profile.open_to_offers', false));
    }

    public function test_database_rejects_duplicate_candidate_profiles_for_concurrent_creation_safety(): void
    {
        $candidate = User::factory()->create(['role' => 'candidate']);
        CandidateProfile::create(['user_id' => $candidate->id]);

        $this->expectException(QueryException::class);
        CandidateProfile::create(['user_id' => $candidate->id]);
    }

    public function test_candidate_preview_page_receives_only_the_discovery_allowlist(): void
    {
        $candidate = User::factory()->create([
            'role' => 'candidate',
            'name' => 'Hidden Candidate',
            'email' => 'hidden@example.test',
        ]);
        CandidateProfile::create([
            'user_id' => $candidate->id,
            'headline' => 'Hidden headline',
            'bio' => 'Hidden bio',
            'skills' => ['PHP'],
            'github_url' => 'https://github.com/hidden',
        ]);

        $this->actingAs($candidate)->get('/profile')->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('discoveryPreview.skills', ['PHP'])
                ->missing('discoveryPreview.name')
                ->missing('discoveryPreview.email')
                ->missing('discoveryPreview.headline')
                ->missing('discoveryPreview.bio')
                ->missing('discoveryPreview.github_url'));
    }

    public function test_candidate_can_save_salary_terms_required_conditions_and_company_exclusions(): void
    {
        $user = User::factory()->create(['role' => 'candidate']);
        $company = Company::create([
            'name' => 'Excluded Co',
            'slug' => 'excluded-co',
            'verification_status' => 'verified',
        ]);

        $this->actingAs($user)->put('/profile', [
            'open_to_offers' => true,
            'pause_discovery' => false,
            'excluded_company_ids' => [$company->id],
            'salary_min' => 2500,
            'salary_max' => null,
            'salary_currency' => 'EUR',
            'salary_period' => 'month',
            'salary_basis' => 'net',
            'required_conditions' => ['salary', 'work_types'],
        ])->assertSessionHasNoErrors();

        $profile = $user->fresh()->candidateProfile;
        $this->assertTrue($profile->open_to_offers);
        $this->assertSame(2500, $profile->salary_min);
        $this->assertNull($profile->salary_max);
        $this->assertSame('EUR', $profile->salary_currency);
        $this->assertSame('month', $profile->salary_period);
        $this->assertSame('net', $profile->salary_basis);
        $this->assertSame(['salary', 'work_types'], $profile->required_conditions);
        $this->assertSame([$company->id], $profile->excludedCompanies()->pluck('companies.id')->all());
    }

    public function test_candidate_must_provide_salary_terms_when_a_salary_amount_is_set(): void
    {
        $user = User::factory()->create(['role' => 'candidate']);

        $this->actingAs($user)->put('/profile', [
            'salary_min' => 2500,
        ])->assertSessionHasErrors([
            'salary_currency',
            'salary_period',
            'salary_basis',
        ]);

        $this->assertDatabaseMissing('candidate_profiles', ['user_id' => $user->id]);
    }

    public function test_candidate_can_leave_salary_unknown_when_no_salary_amount_is_set(): void
    {
        $user = User::factory()->create(['role' => 'candidate']);

        $this->actingAs($user)->put('/profile', [
            'open_to_offers' => false,
        ])->assertSessionHasNoErrors();

        $profile = $user->fresh()->candidateProfile;
        $this->assertNull($profile->salary_min);
        $this->assertNull($profile->salary_max);
        $this->assertNull($profile->salary_currency);
        $this->assertNull($profile->salary_period);
        $this->assertNull($profile->salary_basis);
    }

    public function test_candidate_can_pause_discovery_for_two_weeks_and_expiry_requires_opt_in(): void
    {
        $this->travelTo(now()->startOfSecond());
        $user = User::factory()->create(['role' => 'candidate']);

        $this->actingAs($user)->put('/profile', [
            'open_to_offers' => true,
            'pause_discovery' => true,
        ])->assertSessionHasNoErrors();

        $profile = $user->fresh()->candidateProfile;
        $this->assertSame(now()->addDays(14)->toDateTimeString(), $profile->discovery_paused_until->toDateTimeString());
        $this->assertFalse(DiscoveryProfile::isAvailable($profile));

        $this->travel(15)->days();
        $this->assertTrue(DiscoveryProfile::isAvailable($profile->fresh()));

        $profile->update(['open_to_offers' => false]);
        $this->assertFalse(DiscoveryProfile::isAvailable($profile->fresh()));
    }

    public function test_saving_other_profile_preferences_does_not_extend_an_active_pause(): void
    {
        $this->travelTo(now()->startOfSecond());
        $user = User::factory()->create(['role' => 'candidate']);

        $this->actingAs($user)->put('/profile', [
            'open_to_offers' => true,
            'pause_discovery' => true,
        ])->assertSessionHasNoErrors();

        $profile = $user->fresh()->candidateProfile;
        $originalExpiry = $profile->discovery_paused_until->toDateTimeString();

        $this->travel(3)->days();
        $this->actingAs($user)->put('/profile', [
            'headline' => 'Updated headline',
            'open_to_offers' => true,
            'pause_discovery' => true,
        ])->assertSessionHasNoErrors();

        $this->assertSame($originalExpiry, $user->fresh()->candidateProfile->discovery_paused_until->toDateTimeString());
    }

    public function test_excluded_companies_cannot_see_a_candidate_and_duplicate_exclusions_are_blocked(): void
    {
        $candidate = User::factory()->create(['role' => 'candidate']);
        $profile = CandidateProfile::create(['user_id' => $candidate->id, 'open_to_offers' => true]);
        $company = Company::create([
            'name' => 'Private Company',
            'slug' => 'private-company',
            'verification_status' => 'verified',
        ]);
        $otherCompany = Company::create([
            'name' => 'Other Company',
            'slug' => 'other-company',
            'verification_status' => 'verified',
        ]);

        $profile->excludedCompanies()->attach($company->id);

        $this->assertFalse(DiscoveryProfile::isVisibleToCompany($profile->fresh(), $company));
        $this->assertTrue(DiscoveryProfile::isVisibleToCompany($profile->fresh(), $otherCompany));
        $this->expectException(QueryException::class);
        $profile->excludedCompanies()->attach($company->id);
    }

    public function test_discovery_preview_uses_only_the_structured_allowlist(): void
    {
        $candidate = User::factory()->create([
            'role' => 'candidate',
            'name' => 'Sensitive Name',
            'email' => 'private@example.test',
        ]);
        $profile = CandidateProfile::create([
            'user_id' => $candidate->id,
            'headline' => 'Private headline',
            'bio' => 'Private biography',
            'skills' => ['React'],
            'github_url' => 'https://github.com/private',
            'linkedin_url' => 'https://linkedin.com/in/private',
            'portfolio_url' => 'https://private.example.test',
            'resume_path' => 'private/resume.pdf',
        ]);

        $preview = DiscoveryProfile::for($profile);
        $this->assertSame(['React'], $preview['skills']);
        $this->assertSame([
            'seniority', 'years_experience', 'skills', 'technologies', 'languages', 'work_types',
            'preferred_locations', 'salary_min', 'salary_max', 'salary_currency', 'salary_period',
            'salary_basis', 'required_conditions',
        ], array_keys($preview));
        $this->assertStringNotContainsString('Sensitive Name', json_encode($preview));
        $this->assertStringNotContainsString('private@example.test', json_encode($preview));
        $this->assertStringNotContainsString('Private headline', json_encode($preview));
        $this->assertStringNotContainsString('private/resume.pdf', json_encode($preview));
    }

    public function test_employer_cannot_update_candidate_owned_preferences(): void
    {
        $employer = User::factory()->create(['role' => 'employer']);

        $this->actingAs($employer)->put('/profile', ['open_to_offers' => true])->assertForbidden();
    }

    public function test_excluding_a_company_does_not_delete_an_existing_application(): void
    {
        $candidate = User::factory()->create(['role' => 'candidate']);
        $profile = CandidateProfile::create(['user_id' => $candidate->id]);
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company);
        $application = Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $profile->id,
            'stage' => 'applied',
        ]);

        $this->actingAs($candidate)->put('/profile', [
            'excluded_company_ids' => [$company->id],
            'open_to_offers' => false,
            'pause_discovery' => false,
        ])->assertSessionHasNoErrors();

        $this->assertDatabaseHas('applications', ['id' => $application->id, 'stage' => 'applied']);
    }

    public function test_account_deletion_removes_profile_preferences_and_exclusions(): void
    {
        $candidate = User::factory()->create(['role' => 'candidate']);
        $profile = CandidateProfile::create([
            'user_id' => $candidate->id,
            'open_to_offers' => true,
            'salary_currency' => 'EUR',
        ]);
        $company = Company::create([
            'name' => 'Excluded Co',
            'slug' => 'excluded-co-deletion-test',
            'verification_status' => 'verified',
        ]);
        $profile->excludedCompanies()->attach($company->id);

        $this->actingAs($candidate)->delete('/settings/profile', ['password' => 'password'])->assertRedirect('/');

        $this->assertDatabaseMissing('candidate_profiles', ['id' => $profile->id]);
        $this->assertDatabaseMissing('candidate_excluded_companies', ['candidate_profile_id' => $profile->id]);
    }
}

<?php

namespace Tests\Feature;

use App\Models\CandidateProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * Spec 016: the restyled form keeps the `PUT /profile` contract. Chip fields submit
 * the same arrays the comma-separated fields did.
 */
class CandidateProfileContractTest extends TestCase
{
    use RefreshDatabase;

    private function candidate(): User
    {
        return User::factory()->create(['role' => 'candidate']);
    }

    public function test_the_page_sends_the_same_fields_the_form_reads(): void
    {
        $user = $this->candidate();
        CandidateProfile::create([
            'user_id' => $user->id,
            'headline' => 'Frontend Developer',
            'skills' => ['React', 'TypeScript'],
            'technologies' => ['Vite'],
            'languages' => ['English'],
            'work_type' => 'remote',
        ]);

        $this->actingAs($user)->get('/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('candidate/profile')
                ->where('profile.skills', ['React', 'TypeScript'])
                ->where('profile.technologies', ['Vite'])
                ->where('profile.languages', ['English'])
                ->where('profile.work_type', 'remote')
                ->hasAll([
                    'profile.headline', 'profile.bio', 'profile.seniority', 'profile.years_experience',
                    'profile.github_url', 'profile.linkedin_url', 'profile.portfolio_url',
                    'profile.salary_min', 'profile.salary_max',
                ]));
    }

    public function test_the_page_renders_an_empty_state_without_a_profile(): void
    {
        $this->actingAs($this->candidate())->get('/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('candidate/profile')->where('profile', null));
    }

    public function test_chip_arrays_and_the_other_fields_are_saved(): void
    {
        $user = $this->candidate();

        $this->actingAs($user)->put('/profile', [
            'headline' => 'Backend Developer',
            'bio' => null,
            'seniority' => 'senior',
            'years_experience' => 7,
            'skills' => ['PHP', 'Laravel'],
            'technologies' => ['Docker'],
            'languages' => ['Romanian', 'English'],
            'github_url' => 'https://github.com/example',
            'linkedin_url' => null,
            'portfolio_url' => null,
            'salary_min' => 2000,
            'salary_max' => 3500,
            'work_type' => 'hybrid',
        ])->assertSessionHasNoErrors()->assertRedirect();

        $profile = $user->fresh()->candidateProfile;
        $this->assertSame(['PHP', 'Laravel'], $profile->skills);
        $this->assertSame(['Docker'], $profile->technologies);
        $this->assertSame(['Romanian', 'English'], $profile->languages);
        $this->assertSame('hybrid', $profile->work_type);
        $this->assertSame(7, $profile->years_experience);
        $this->assertSame(2000, $profile->salary_min);
    }

    public function test_removing_every_chip_saves_empty_arrays(): void
    {
        $user = $this->candidate();
        CandidateProfile::create(['user_id' => $user->id, 'skills' => ['React'], 'languages' => ['English']]);

        $this->actingAs($user)->put('/profile', ['skills' => [], 'technologies' => [], 'languages' => []])
            ->assertSessionHasNoErrors();

        $profile = $user->fresh()->candidateProfile;
        $this->assertSame([], $profile->skills);
        $this->assertSame([], $profile->languages);
    }

    public function test_validation_errors_come_back_per_field(): void
    {
        $this->actingAs($this->candidate())->put('/profile', [
            'work_type' => 'moon',
            'salary_min' => 3000,
            'salary_max' => 1000,
            'skills' => [str_repeat('x', 61)],
            'portfolio_url' => 'not a url',
        ])->assertSessionHasErrors(['work_type', 'salary_max', 'skills.0', 'portfolio_url']);
    }
}

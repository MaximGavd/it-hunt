<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 010 (T003): the Home page's `featured` prop. A candidate with a profile gets the
 * three best matches with their `match`; everyone else gets the three newest published
 * vacancies with `match: null`.
 */
class HomeFeaturedTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_a_guest_gets_the_three_newest_published_vacancies_without_a_match(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['title' => 'Oldest', 'published_at' => now()->subDays(4)]);
        $this->makeVacancy($company, ['title' => 'Newest', 'published_at' => now()->subDay()]);
        $this->makeVacancy($company, ['title' => 'Third', 'published_at' => now()->subDays(3)]);
        $this->makeVacancy($company, ['title' => 'Second', 'published_at' => now()->subDays(2)]);
        $this->makeVacancy($company, ['title' => 'Draft', 'status' => 'draft', 'published_at' => null]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('home')
                ->has('featured', 3)
                ->where('featured.0.title', 'Newest')
                ->where('featured.1.title', 'Second')
                ->where('featured.2.title', 'Third')
                ->where('featured.0.match', null)
                ->where('featured.1.match', null)
                ->where('featured.2.match', null)
                ->where('featured.0.company.name', 'Acme')
                ->has('featured.0.slug')
                ->has('featured.0.salary'));
    }

    public function test_cards_carry_the_employment_type_and_the_company_verification(): void
    {
        $verified = $this->makeCompany(true, 'Verified Co');
        $pending = $this->makeCompany(false, 'Pending Co');
        $this->makeVacancy($verified, ['title' => 'Verified job', 'employment_type' => 'full', 'published_at' => now()->subDay()]);
        $this->makeVacancy($pending, ['title' => 'Pending job', 'employment_type' => null, 'published_at' => now()->subDays(2)]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('featured.0.title', 'Verified job')
                ->where('featured.0.employment_type', 'full')
                ->where('featured.0.company.verified', true)
                ->where('featured.0.match', null)
                ->where('featured.1.title', 'Pending job')
                ->where('featured.1.employment_type', null)
                ->where('featured.1.company.verified', false));
    }

    public function test_a_candidate_with_a_profile_gets_the_best_matches_with_their_match(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['title' => 'Weak', 'required_skills' => ['Cobol'], 'technologies' => ['Cobol']]);
        $this->makeVacancy($company, ['title' => 'Best', 'required_skills' => ['React', 'TypeScript'], 'technologies' => ['React']]);
        $this->makeVacancy($company, ['title' => 'Middle', 'required_skills' => ['React', 'GraphQL'], 'technologies' => ['React']]);
        $this->makeVacancy($company, ['title' => 'Fourth', 'required_skills' => ['Fortran'], 'technologies' => ['Fortran'], 'seniority' => 'lead']);

        $candidate = $this->makeCandidate(['skills' => ['React', 'TypeScript'], 'technologies' => ['React']]);

        $this->actingAs($candidate)->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('home')
                ->has('featured', 3)
                ->where('featured.0.title', 'Best')
                ->where('featured.1.title', 'Middle')
                ->where('featured.2.title', 'Weak')
                ->has('featured.0.match', fn (Assert $match) => $match
                    ->has('score')
                    ->has('category')
                    ->has('reason')
                    ->has('is_ai')
                    ->etc()));
    }

    public function test_a_signed_in_user_without_a_profile_gets_the_newest_vacancies_without_a_match(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['title' => 'Newest', 'published_at' => now()->subDay()]);
        $this->makeVacancy($company, ['title' => 'Older', 'published_at' => now()->subDays(2)]);

        $user = User::factory()->create(['role' => 'candidate']);

        $this->actingAs($user)->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('featured', 2)
                ->where('featured.0.title', 'Newest')
                ->where('featured.0.match', null));
    }

    public function test_featured_is_empty_when_nothing_is_published(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('featured', 0));
    }
}

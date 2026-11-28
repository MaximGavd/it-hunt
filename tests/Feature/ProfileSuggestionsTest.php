<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 016 T005 and T006: profile strength on the profile page and in the shared sidebar
 * prop, and skill suggestions drawn only from published vacancies.
 */
class ProfileSuggestionsTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private ?Company $company = null;

    /** @param  list<string>  $skills */
    private function vacancy(array $skills, string $status = 'published'): Vacancy
    {
        return $this->makeVacancy($this->company ??= $this->makeCompany(), [
            'required_skills' => $skills,
            'status' => $status,
        ]);
    }

    private function suggestionsFor(User $user): array
    {
        $suggestions = null;

        $this->actingAs($user)->get('/profile')
            ->assertOk()
            ->assertInertia(function (Assert $page) use (&$suggestions) {
                $suggestions = $page->toArray()['props']['suggestions'];
            });

        return $suggestions;
    }

    public function test_suggestions_rank_by_how_many_published_vacancies_require_the_skill(): void
    {
        $this->vacancy(['Go', 'Docker', 'PHP']);
        $this->vacancy(['Go', 'Docker']);
        $this->vacancy(['Go']);
        $user = $this->makeCandidate(['skills' => []]);

        $this->assertSame(['Go', 'Docker', 'PHP'], $this->suggestionsFor($user));
    }

    public function test_ties_are_broken_alphabetically(): void
    {
        $this->vacancy(['Rust', 'Elixir', 'Zig']);
        $user = $this->makeCandidate(['skills' => []]);

        $this->assertSame(['Elixir', 'Rust', 'Zig'], $this->suggestionsFor($user));
    }

    public function test_skills_already_on_the_profile_are_excluded_ignoring_case(): void
    {
        $this->vacancy(['React', 'Go', 'Docker']);
        $user = $this->makeCandidate(['skills' => ['react', ' DOCKER ']]);

        $this->assertSame(['Go'], $this->suggestionsFor($user));
    }

    public function test_same_skill_spelled_differently_counts_once_and_keeps_the_common_spelling(): void
    {
        $this->vacancy(['TypeScript']);
        $this->vacancy(['typescript']);
        $this->vacancy(['TypeScript']);
        $this->vacancy(['Go']);
        $user = $this->makeCandidate(['skills' => []]);

        $this->assertSame(['TypeScript', 'Go'], $this->suggestionsFor($user));
    }

    public function test_at_most_eight_are_returned(): void
    {
        $this->vacancy(['A1', 'B2', 'C3', 'D4', 'E5', 'F6', 'G7', 'H8', 'I9', 'J10']);
        $user = $this->makeCandidate(['skills' => []]);

        $this->assertCount(8, $this->suggestionsFor($user));
    }

    public function test_only_published_vacancies_contribute(): void
    {
        $this->vacancy(['Haskell'], 'draft');
        $this->vacancy(['Clojure'], 'closed');
        $deleted = $this->vacancy(['Perl']);
        $deleted->delete();
        $this->vacancy(['Kotlin']);
        $user = $this->makeCandidate(['skills' => []]);

        $this->assertSame(['Kotlin'], $this->suggestionsFor($user));
    }

    public function test_blank_and_non_string_entries_are_ignored(): void
    {
        $this->vacancy(['', '  ', 'Swift']);
        $user = $this->makeCandidate(['skills' => []]);

        $this->assertSame(['Swift'], $this->suggestionsFor($user));
    }

    public function test_a_candidate_without_a_profile_gets_suggestions_too(): void
    {
        $this->vacancy(['Go']);

        $this->assertSame(['Go'], $this->suggestionsFor(User::factory()->create(['role' => 'candidate'])));
    }

    public function test_suggestions_carry_no_personal_data(): void
    {
        $this->vacancy(['Go']);
        $user = $this->makeCandidate(['headline' => 'Secret Headline', 'skills' => []]);

        $this->actingAs($user)->get('/profile')->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('suggestions', ['Go'])
                ->etc());
        $this->assertStringNotContainsString(
            $user->email,
            json_encode($this->suggestionsFor($user)),
        );
    }

    public function test_the_profile_page_reports_the_strength(): void
    {
        $user = $this->makeCandidate([
            'headline' => 'Dev',
            'skills' => ['PHP'],
            'years_experience' => 3,
        ]);

        $this->actingAs($user)->get('/profile')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('strength', 50)->etc());
    }

    public function test_an_empty_profile_page_reports_zero(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'candidate']))->get('/profile')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('strength', 0)->etc());
    }

    public function test_the_shared_prop_feeds_the_sidebar_for_candidates_only(): void
    {
        $candidate = $this->makeCandidate(['headline' => 'Dev', 'skills' => ['PHP'], 'years_experience' => 3]);

        $this->actingAs($candidate)->get('/dashboard')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('profileStrength', 50)->etc());

        $hr = $this->makeHr($this->makeCompany());

        $this->actingAs($hr)->get('/dashboard')
            ->assertInertia(fn (Assert $page) => $page->where('profileStrength', null)->etc());
    }

    public function test_saving_the_profile_updates_the_strength(): void
    {
        $user = $this->makeCandidate(['headline' => null, 'skills' => [], 'years_experience' => null]);

        $this->actingAs($user)->put('/profile', ['headline' => 'Dev', 'preferred_locations' => ['Chisinau']])
            ->assertSessionHasNoErrors();

        $this->actingAs($user)->get('/profile')
            ->assertInertia(fn (Assert $page) => $page
                ->where('strength', 33)
                ->where('profile.preferred_locations', ['Chisinau'])
                ->etc());
    }
}

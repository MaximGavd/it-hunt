<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 001 T017 (FR-001/FR-002/FR-003): related roles surface for a technology
 * query without exact title wording, ranked by relevance; filters narrow results.
 */
class SearchTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_technology_query_returns_related_roles_ranked(): void
    {
        $company = $this->makeCompany();

        $frontend = $this->makeVacancy($company, [
            'title' => 'Frontend Engineer',
            'required_skills' => ['React', 'TypeScript'],
            'technologies' => ['React', 'Next.js'],
        ]);
        $js = $this->makeVacancy($company, [
            'title' => 'JavaScript Engineer',
            'required_skills' => ['JavaScript'],
            'technologies' => ['React'],
        ]);
        $php = $this->makeVacancy($company, [
            'title' => 'Backend Developer',
            'required_skills' => ['PHP', 'Laravel'],
            'technologies' => ['Laravel'],
            'description' => 'Server-side APIs with Laravel.',
        ]);
        $draft = $this->makeVacancy($company, [
            'title' => 'React Draft Role',
            'status' => 'draft',
            'published_at' => null,
        ]);

        $response = $this->get('/jobs?q=React');

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('search')
            ->where('meta.ai', false)
            ->where('meta.total', 2)
            ->has('results', 2)
        );

        $titles = collect($response->inertiaPage()['props']['results'])->pluck('title');
        $this->assertContains('Frontend Engineer', $titles);
        $this->assertContains('JavaScript Engineer', $titles);
        $this->assertNotContains('Backend Developer', $titles);
        $this->assertNotContains('React Draft Role', $titles);

        // Ranked: results ordered by descending relevance.
        $relevances = collect($response->inertiaPage()['props']['results'])->pluck('relevance');
        $this->assertEquals($relevances->sortDesc()->values()->all(), $relevances->all());
    }

    public function test_filters_narrow_results(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['title' => 'Senior React Dev', 'seniority' => 'senior']);
        $this->makeVacancy($company, ['title' => 'Junior React Dev', 'seniority' => 'junior']);

        $response = $this->get('/jobs?q=React&seniority=senior');

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('meta.total', 1)
            ->where('results.0.title', 'Senior React Dev')
        );
    }

    /** @return list<string> titles in result order */
    private function sortedTitles(string $url): array
    {
        $response = $this->get($url)->assertOk();

        return collect($response->inertiaPage()['props']['results'])->pluck('title')->all();
    }

    private function makeSortScenario(): void
    {
        $company = $this->makeCompany();
        // "Strong" matches the term in title+skills+stack; "Weak" only in the description.
        $this->makeVacancy($company, [
            'title' => 'Weak React Match',
            'required_skills' => ['Go'],
            'technologies' => ['Go'],
            'description' => 'Some React exposure.',
            'published_at' => now()->subDays(1),
            'salary_min' => 1000,
            'salary_max' => 2000,
        ]);
        $this->makeVacancy($company, [
            'title' => 'Strong React Match',
            'required_skills' => ['React'],
            'technologies' => ['React'],
            'published_at' => now()->subDays(10),
            'salary_min' => 3000,
            'salary_max' => 4000,
        ]);
        $this->makeVacancy($company, [
            'title' => 'Mid React Match',
            'required_skills' => ['Go'],
            'technologies' => ['React'],
            'description' => 'Server work.',
            'published_at' => now()->subDays(5),
            'salary_min' => null,
            'salary_max' => null,
        ]);
    }

    public function test_sort_relevance_ranks_by_relevance(): void
    {
        $this->makeSortScenario();

        $this->assertSame(
            ['Strong React Match', 'Mid React Match', 'Weak React Match'],
            $this->sortedTitles('/jobs?q=React&sort=relevance'),
        );
    }

    public function test_sort_newest_orders_by_published_date(): void
    {
        $this->makeSortScenario();

        $this->assertSame(
            ['Weak React Match', 'Mid React Match', 'Strong React Match'],
            $this->sortedTitles('/jobs?q=React&sort=newest'),
        );
    }

    public function test_sort_salary_orders_highest_first_with_unlisted_last(): void
    {
        $this->makeSortScenario();

        $this->assertSame(
            ['Strong React Match', 'Weak React Match', 'Mid React Match'],
            $this->sortedTitles('/jobs?q=React&sort=salary'),
        );
    }

    public function test_unknown_or_missing_sort_means_relevance(): void
    {
        $this->makeSortScenario();
        $relevance = $this->sortedTitles('/jobs?q=React&sort=relevance');

        $this->assertSame($relevance, $this->sortedTitles('/jobs?q=React&sort=bogus'));
        $this->assertSame($relevance, $this->sortedTitles('/jobs?q=React'));
        $this->assertSame($relevance, $this->sortedTitles('/jobs?q=React&sort[]=newest'));
    }

    public function test_sort_applies_without_a_query(): void
    {
        $this->makeSortScenario();

        $this->assertSame(
            ['Strong React Match', 'Weak React Match', 'Mid React Match'],
            $this->sortedTitles('/jobs?sort=salary'),
        );
        $this->assertSame(
            ['Weak React Match', 'Mid React Match', 'Strong React Match'],
            $this->sortedTitles('/jobs?sort=newest'),
        );
    }

    public function test_applied_filters_echo_the_sort(): void
    {
        $this->makeSortScenario();

        $this->get('/jobs?sort=newest')->assertInertia(fn (Assert $page) => $page
            ->where('applied_filters.sort', 'newest'));
        $this->get('/jobs?sort=bogus')->assertInertia(fn (Assert $page) => $page
            ->where('applied_filters.sort', 'relevance'));
    }

    public function test_no_results_returns_suggestions_not_dead_end(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company);

        $response = $this->get('/jobs?q=zzzunmatchablezzz');

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('meta.total', 0)
            ->has('suggestions')
        );

        $this->assertNotEmpty($response->inertiaPage()['props']['suggestions']);
    }

    public function test_legacy_services_route_redirects_to_jobs_preserving_query(): void
    {
        $this->get('/services?search=React')
            ->assertStatus(301)
            ->assertRedirect('/jobs?search=React');
    }
}

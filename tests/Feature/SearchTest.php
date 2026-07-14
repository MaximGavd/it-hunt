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

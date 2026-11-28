<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 012 T006: the vacancy page carries up to three similar jobs. Other
 * published vacancies that share the most required skills, same seniority
 * first, newest as the tie-break. Deterministic, no model.
 */
class SimilarVacanciesTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    /** @return list<string> */
    private function similarSlugs(string $slug): array
    {
        $similar = $this->get('/jobs/'.$slug)->assertOk()->inertiaPage()['props']['similar'];

        return array_map(fn (array $card) => $card['slug'], $similar);
    }

    public function test_most_shared_skills_rank_first_then_same_seniority_then_newest(): void
    {
        $company = $this->makeCompany();
        $base = $this->makeVacancy($company, [
            'slug' => 'base',
            'required_skills' => ['React', 'TypeScript', 'GraphQL'],
            'seniority' => 'senior',
        ]);

        $this->makeVacancy($company, ['slug' => 'one-shared', 'required_skills' => ['react'], 'seniority' => 'senior', 'published_at' => now()->subDay()]);
        $this->makeVacancy($company, ['slug' => 'three-shared', 'required_skills' => ['GraphQL', 'TypeScript', 'REACT'], 'seniority' => 'junior', 'published_at' => now()->subDays(9)]);
        $this->makeVacancy($company, ['slug' => 'two-old-junior', 'required_skills' => ['React', 'TypeScript'], 'seniority' => 'junior', 'published_at' => now()->subDays(5)]);
        $this->makeVacancy($company, ['slug' => 'two-old-senior', 'required_skills' => ['React', 'TypeScript'], 'seniority' => 'senior', 'published_at' => now()->subDays(8)]);
        $this->makeVacancy($company, ['slug' => 'two-new-senior', 'required_skills' => ['React', 'TypeScript'], 'seniority' => 'senior', 'published_at' => now()->subDays(2)]);

        $this->assertSame(['three-shared', 'two-new-senior', 'two-old-senior'], $this->similarSlugs($base->slug));
    }

    public function test_equal_skills_and_seniority_fall_back_to_newest_first(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['slug' => 'base', 'required_skills' => ['React']]);
        $this->makeVacancy($company, ['slug' => 'older', 'required_skills' => ['React'], 'published_at' => now()->subDays(4)]);
        $this->makeVacancy($company, ['slug' => 'newer', 'required_skills' => ['React'], 'published_at' => now()->subDay()]);

        $this->assertSame(['newer', 'older'], $this->similarSlugs('base'));
    }

    public function test_excludes_itself_drafts_closed_and_vacancies_with_no_shared_skill(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['slug' => 'base', 'required_skills' => ['React']]);
        $this->makeVacancy($company, ['slug' => 'draft', 'required_skills' => ['React'], 'status' => 'draft', 'published_at' => null]);
        $this->makeVacancy($company, ['slug' => 'closed', 'required_skills' => ['React'], 'status' => 'closed']);
        $this->makeVacancy($company, ['slug' => 'unrelated', 'required_skills' => ['PHP']]);
        $this->makeVacancy($company, ['slug' => 'related', 'required_skills' => ['React']]);

        $this->assertSame(['related'], $this->similarSlugs('base'));
    }

    public function test_a_closed_vacancy_page_still_lists_similar_published_jobs(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['slug' => 'base', 'required_skills' => ['React'], 'status' => 'closed']);
        $this->makeVacancy($company, ['slug' => 'related', 'required_skills' => ['React']]);

        $this->assertSame(['related'], $this->similarSlugs('base'));
    }

    public function test_at_most_three_and_empty_without_required_skills(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, ['slug' => 'base', 'required_skills' => ['React']]);
        foreach (range(1, 5) as $i) {
            $this->makeVacancy($company, ['slug' => 'peer-'.$i, 'required_skills' => ['React']]);
        }
        $this->makeVacancy($company, ['slug' => 'bare', 'required_skills' => []]);

        $this->assertCount(3, $this->similarSlugs('base'));
        $this->assertSame([], $this->similarSlugs('bare'));
    }

    public function test_cards_carry_what_the_row_shows(): void
    {
        $this->makeVacancy($this->makeCompany(), ['slug' => 'base', 'required_skills' => ['React']]);
        $this->makeVacancy($this->makeCompany(false, 'Pending Co'), [
            'slug' => 'peer',
            'title' => 'React Developer',
            'required_skills' => ['React'],
            'technologies' => ['Vite'],
            'seniority' => 'mid',
            'work_type' => 'remote',
            'location' => 'Chisinau',
            'salary_min' => 1000,
            'salary_max' => 2000,
            'currency' => 'EUR',
        ]);

        $card = $this->get('/jobs/base')->assertOk()->inertiaPage()['props']['similar'][0];

        $this->assertSame('React Developer', $card['title']);
        $this->assertSame('peer', $card['slug']);
        $this->assertSame('Pending Co', $card['company']['name']);
        $this->assertFalse($card['company']['verified']);
        $this->assertSame('Chisinau', $card['location']);
        $this->assertSame('mid', $card['seniority']);
        $this->assertSame('remote', $card['work_type']);
        $this->assertSame(['React'], $card['required_skills']);
        $this->assertSame(['Vite'], $card['technologies']);
        $this->assertSame(['min' => 1000, 'max' => 2000, 'currency' => 'EUR'], $card['salary']['original']);
        $this->assertArrayHasKey('published_at', $card);
    }
}

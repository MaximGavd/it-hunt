<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\CandidateProfile;
use App\Models\User;
use App\Models\VacancyView;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 019 T001: summary numbers and per-vacancy new_count / top_match on the employer vacancies index.
 */
class EmployerVacancySummaryTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private function apply($vacancy, int $score, string $category, int $daysAgo = 0): Application
    {
        $user = User::factory()->create(['role' => 'candidate']);
        $profile = CandidateProfile::create(['user_id' => $user->id, 'headline' => 'Dev']);

        $application = Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $profile->id,
            'stage' => 'applied',
            'ai_match_score' => $score,
            'ai_category' => $category,
        ]);
        $application->forceFill(['created_at' => now()->subDays($daysAgo)])->save();

        return $application;
    }

    public function test_index_exposes_summary_and_per_vacancy_counts(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $published = $this->makeVacancy($company, ['title' => 'Published one']);
        $draft = $this->makeVacancy($company, ['title' => 'Draft one', 'status' => 'draft', 'published_at' => null]);
        $empty = $this->makeVacancy($company, ['title' => 'No applicants']);

        $this->apply($published, 93, 'excellent', 1);
        $this->apply($published, 71, 'good', 3);
        $this->apply($published, 88, 'excellent', 20);
        $this->apply($draft, 99, 'excellent', 0);

        VacancyView::create(['vacancy_id' => $published->id, 'created_at' => now()]);
        VacancyView::create(['vacancy_id' => $published->id, 'created_at' => now()]);

        // Another company's data must never leak into the numbers.
        $other = $this->makeCompany(name: 'Other');
        $this->apply($this->makeVacancy($other), 95, 'excellent');

        $this->actingAs($hr)->get('/employer/vacancies')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('employer/vacancies/index')
            ->where('summary.published', 2)
            ->where('summary.applications', 4)
            ->where('summary.new_applications', 3)
            ->where('summary.excellent_matches', 2)
            ->where('summary.views', 2)
            ->where('vacancies', function ($vacancies) use ($published, $draft, $empty) {
                $byId = collect($vacancies)->keyBy('id');

                return $byId[$published->id]['new_count'] === 2
                    && $byId[$published->id]['top_match'] === 93
                    && $byId[$draft->id]['new_count'] === 1
                    && $byId[$draft->id]['top_match'] === 99
                    && $byId[$empty->id]['new_count'] === 0
                    && $byId[$empty->id]['top_match'] === null;
            })
        );
    }

    public function test_summary_is_zero_without_a_company(): void
    {
        $hr = User::factory()->create(['role' => 'hr']);

        $this->actingAs($hr)->get('/employer/vacancies')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('company', null)
            ->where('summary.published', 0)
            ->where('summary.applications', 0)
            ->where('summary.new_applications', 0)
            ->where('summary.excellent_matches', 0)
            ->where('summary.views', 0)
        );
    }
}

<?php

namespace Tests\Feature;

use App\Models\Vacancy;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 028 phase 2 (AC-2, AC-3, AC-5): pilot vacancy terms are stored, validated, shown where known
 * and left unknown, never guessed, for vacancies saved before they existed.
 */
class VacancyTermsTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private const TERM_COLUMNS = [
        'salary_period', 'salary_basis', 'office_days', 'work_from_moldova',
        'team_languages', 'interview_languages', 'hiring_stages',
    ];

    private function migration(): Migration
    {
        $files = glob(database_path('migrations/*_add_pilot_terms_to_vacancies.php'));
        $this->assertCount(1, $files);

        return require $files[0];
    }

    /** @return array<string, mixed> */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'title' => 'Backend Engineer',
            'description' => 'Build APIs.',
            'salary_min' => 2000,
            'salary_max' => 3000,
            'currency' => 'EUR',
        ], $overrides);
    }

    // ── Storage and reversibility (T002) ──────────────────────────────────────────────

    public function test_the_migration_adds_nullable_columns_and_old_vacancies_stay_unknown(): void
    {
        $migration = $this->migration();
        $migration->down();

        $company = $this->makeCompany();
        $old = $this->makeVacancy($company, ['salary_min' => 1000, 'salary_max' => 2000, 'currency' => 'EUR']);

        $migration->up();

        foreach (self::TERM_COLUMNS as $column) {
            $this->assertTrue(Schema::hasColumn('vacancies', $column), $column);
            $this->assertNull(DB::table('vacancies')->where('id', $old->id)->value($column), "{$column} must stay NULL");
        }

        $fresh = $old->fresh();
        $this->assertSame(1000, $fresh->salary_min);
        $this->assertNull($fresh->work_from_moldova);
        $this->assertNull($fresh->office_days);
    }

    public function test_the_migration_is_reversible_and_keeps_the_original_salary(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, ['salary_min' => 1000, 'salary_max' => 2000, 'currency' => 'EUR', 'office_days' => 2]);

        $migration = $this->migration();
        $migration->down();

        foreach (self::TERM_COLUMNS as $column) {
            $this->assertFalse(Schema::hasColumn('vacancies', $column), $column);
        }
        $this->assertSame(1000, (int) DB::table('vacancies')->where('id', $vacancy->id)->value('salary_min'));
        $this->assertSame('EUR', DB::table('vacancies')->where('id', $vacancy->id)->value('currency'));

        $migration->up();

        $this->assertTrue(Schema::hasColumn('vacancies', 'salary_basis'));
    }

    // ── Validation and saving (T002) ──────────────────────────────────────────────────

    public function test_an_employer_can_record_and_edit_every_term(): void
    {
        Queue::fake();
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->post('/employer/vacancies', $this->payload([
            'salary_period' => 'month',
            'salary_basis' => 'net',
            'office_days' => 2,
            'work_from_moldova' => true,
            'team_languages' => ['English', ' Romanian '],
            'interview_languages' => ['English'],
            'hiring_stages' => ['Intro call', 'Technical interview', 'Offer'],
        ]))->assertRedirect();

        $vacancy = Vacancy::query()->where('title', 'Backend Engineer')->firstOrFail();
        $this->assertSame('month', $vacancy->salary_period);
        $this->assertSame('net', $vacancy->salary_basis);
        $this->assertSame(2, $vacancy->office_days);
        $this->assertTrue($vacancy->work_from_moldova);
        $this->assertSame(['English', 'Romanian'], $vacancy->team_languages);
        $this->assertSame(['English'], $vacancy->interview_languages);
        $this->assertSame(['Intro call', 'Technical interview', 'Offer'], $vacancy->hiring_stages);

        $this->actingAs($hr)->put("/employer/vacancies/{$vacancy->id}", $this->payload([
            'salary_period' => 'year',
            'salary_basis' => 'gross',
            'office_days' => 0,
            'work_from_moldova' => false,
            'team_languages' => [],
        ]))->assertRedirect();

        $fresh = $vacancy->fresh();
        $this->assertSame('year', $fresh->salary_period);
        $this->assertSame('gross', $fresh->salary_basis);
        $this->assertSame(0, $fresh->office_days, 'zero office days is a known value, not unknown');
        $this->assertFalse($fresh->work_from_moldova, 'false is a known "not permitted", not unknown');
        $this->assertNull($fresh->team_languages, 'an emptied list goes back to unknown');
    }

    public function test_omitted_terms_stay_unknown_and_empty_lists_are_stored_as_unknown(): void
    {
        Queue::fake();
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->post('/employer/vacancies', $this->payload([
            'salary_period' => '',
            'salary_basis' => null,
            'office_days' => '',
            'work_from_moldova' => null,
            'team_languages' => [],
            'hiring_stages' => ['  ', ''],
        ]))->assertRedirect();

        $vacancy = Vacancy::query()->where('title', 'Backend Engineer')->firstOrFail();
        foreach (self::TERM_COLUMNS as $column) {
            $this->assertNull($vacancy->getRawOriginal($column), "{$column} must be NULL");
        }
    }

    public function test_a_save_that_omits_the_terms_keeps_what_is_stored(): void
    {
        Queue::fake();
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $vacancy = $this->makeVacancy($company, ['salary_period' => 'month', 'office_days' => 3]);

        $this->actingAs($hr)->put("/employer/vacancies/{$vacancy->id}", $this->payload())->assertRedirect();

        $this->assertSame('month', $vacancy->fresh()->salary_period);
        $this->assertSame(3, $vacancy->fresh()->office_days);
    }

    public function test_invalid_terms_are_rejected_and_nothing_is_saved(): void
    {
        Queue::fake();
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);

        $this->actingAs($hr)->post('/employer/vacancies', $this->payload([
            'salary_period' => 'fortnight',
            'salary_basis' => 'pretax',
            'office_days' => 8,
            'work_from_moldova' => 'maybe',
            'team_languages' => 'English',
            'hiring_stages' => array_fill(0, 11, 'Stage'),
        ]))->assertSessionHasErrors([
            'salary_period', 'salary_basis', 'office_days', 'work_from_moldova', 'team_languages', 'hiring_stages',
        ]);

        $this->assertSame(0, Vacancy::query()->count());

        $this->actingAs($hr)->post('/employer/vacancies', $this->payload(['office_days' => -1]))
            ->assertSessionHasErrors('office_days');
    }

    public function test_the_editor_receives_the_stored_terms(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $vacancy = $this->makeVacancy($company, [
            'salary_period' => 'month',
            'salary_basis' => 'gross',
            'office_days' => 1,
            'work_from_moldova' => true,
            'team_languages' => ['English'],
        ]);
        $old = $this->makeVacancy($company);

        $this->actingAs($hr)->get("/employer/vacancies/{$vacancy->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('employer/vacancies/form')
            ->where('vacancy.salary_period', 'month')
            ->where('vacancy.salary_basis', 'gross')
            ->where('vacancy.office_days', 1)
            ->where('vacancy.work_from_moldova', true)
            ->where('vacancy.team_languages', ['English'])
            ->where('vacancy.interview_languages', [])
            ->where('vacancy.hiring_stages', [])
        );

        $this->actingAs($hr)->get("/employer/vacancies/{$old->id}/edit")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('vacancy.salary_period', null)
            ->where('vacancy.salary_basis', null)
            ->where('vacancy.office_days', null)
            ->where('vacancy.work_from_moldova', null)
        );
    }

    // ── Public details and search cards (T003) ────────────────────────────────────────

    public function test_vacancy_details_show_known_terms_and_original_salary_basis_and_period(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, [
            'salary_min' => 2000,
            'salary_max' => 3200,
            'currency' => 'EUR',
            'salary_period' => 'month',
            'salary_basis' => 'net',
            'office_days' => 0,
            'work_from_moldova' => false,
            'team_languages' => ['English', 'Romanian'],
            'interview_languages' => ['English'],
            'hiring_stages' => ['Intro call', 'Offer'],
        ]);

        $this->get('/jobs/'.$vacancy->slug)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('vacancy')
            ->where('vacancy.salary.original.min', 2000)
            ->where('vacancy.salary.original.max', 3200)
            ->where('vacancy.salary.original.currency', 'EUR')
            ->where('vacancy.salary.original.period', 'month')
            ->where('vacancy.salary.original.basis', 'net')
            ->where('vacancy.terms.office_days', 0)
            ->where('vacancy.terms.work_from_moldova', false)
            ->where('vacancy.terms.team_languages', ['English', 'Romanian'])
            ->where('vacancy.terms.interview_languages', ['English'])
            ->where('vacancy.terms.hiring_stages', ['Intro call', 'Offer'])
        );
    }

    public function test_a_vacancy_saved_before_the_terms_existed_shows_every_term_as_unknown(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, ['salary_min' => 2000, 'salary_max' => 3200, 'currency' => 'EUR']);

        $this->get('/jobs/'.$vacancy->slug)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('vacancy.terms.office_days', null)
            ->where('vacancy.terms.work_from_moldova', null)
            ->where('vacancy.terms.team_languages', null)
            ->where('vacancy.terms.interview_languages', null)
            ->where('vacancy.terms.hiring_stages', null)
            ->where('vacancy.salary.original.min', 2000)
            ->missing('vacancy.salary.original.period')
            ->missing('vacancy.salary.original.basis')
        );
    }

    public function test_search_cards_carry_period_and_basis_only_when_stated(): void
    {
        $company = $this->makeCompany();
        $this->makeVacancy($company, [
            'title' => 'Stated Engineer',
            'salary_min' => 1000,
            'salary_max' => 2000,
            'currency' => 'EUR',
            'salary_period' => 'month',
            'salary_basis' => 'gross',
            'published_at' => now(),
        ]);
        $this->makeVacancy($company, [
            'title' => 'Silent Engineer',
            'salary_min' => 1000,
            'salary_max' => 2000,
            'currency' => 'EUR',
            'published_at' => now()->subDay(),
        ]);

        $this->get('/jobs?sort=newest')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('results.0.salary.original.period', 'month')
            ->where('results.0.salary.original.basis', 'gross')
            ->where('results.1.salary.original.min', 1000)
            ->missing('results.1.salary.original.period')
            ->missing('results.1.salary.original.basis')
        );
    }

    public function test_terms_are_public_but_no_candidate_data_reaches_a_guest(): void
    {
        $company = $this->makeCompany();
        $vacancy = $this->makeVacancy($company, ['work_from_moldova' => true]);
        $this->makeCandidate(['headline' => 'Secret Headline']);

        $response = $this->get('/jobs/'.$vacancy->slug)->assertOk();

        $response->assertInertia(fn (Assert $page) => $page
            ->where('vacancy.terms.work_from_moldova', true)
            ->where('match', null)
        );
        $this->assertStringNotContainsString('Secret Headline', $response->getContent());
    }
}

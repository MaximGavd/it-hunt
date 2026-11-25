<?php

namespace Tests\Feature;

use App\Models\ContentTranslation;
use App\Services\Translation\NullTranslationProvider;
use App\Services\Translation\TranslationProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 005 US3 T037: the HR/Employer vacancy editor always receives, and saves,
 * the original text, even with another language active and a stored
 * translation for that vacancy (FR-427, FR-442, SC-409).
 */
class EmployerEditorOriginalTextTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    public function test_the_edit_form_props_hold_the_original_title_and_description_with_ru_active_and_a_stored_ro_translation(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $vacancy = $this->makeVacancy($company, [
            'title' => 'Frontend Engineer',
            'description' => 'Build UIs with React and TypeScript.',
        ]);

        foreach (['title' => 'Inginer Frontend', 'description' => 'Construiește interfețe cu React și TypeScript.'] as $field => $text) {
            ContentTranslation::create([
                'translatable_type' => 'vacancy',
                'translatable_id' => $vacancy->id,
                'field' => $field,
                'locale' => 'ro',
                'source_hash' => hash('sha256', $vacancy->{$field}),
                'source_locale' => 'en',
                'text' => $text,
                'provider' => 'fake',
            ]);
        }

        $this->actingAs($hr)
            ->withSession(['language' => 'ru'])
            ->get("/employer/vacancies/{$vacancy->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('employer/vacancies/form')
                ->where('locale', 'ru')
                ->where('vacancy.title', 'Frontend Engineer')
                ->where('vacancy.description', 'Build UIs with React and TypeScript.')
                ->missing('translated')
                ->missing('contentTranslations')
            );
    }

    public function test_the_edit_form_props_stay_original_when_the_active_language_has_a_stored_translation(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $vacancy = $this->makeVacancy($company, ['title' => 'Inginer Frontend', 'description' => 'Construim interfețe.']);

        ContentTranslation::create([
            'translatable_type' => 'vacancy',
            'translatable_id' => $vacancy->id,
            'field' => 'title',
            'locale' => 'ru',
            'source_hash' => hash('sha256', 'Inginer Frontend'),
            'source_locale' => 'ro',
            'text' => 'Фронтенд-инженер',
            'provider' => 'fake',
        ]);

        $this->actingAs($hr)
            ->withSession(['language' => 'ru'])
            ->get("/employer/vacancies/{$vacancy->id}/edit")
            ->assertInertia(fn (Assert $page) => $page
                ->where('vacancy.title', 'Inginer Frontend')
                ->where('vacancy.description', 'Construim interfețe.')
            );
    }

    public function test_saving_with_ru_active_writes_exactly_the_submitted_text_and_never_a_translation(): void
    {
        $this->app->instance(TranslationProvider::class, new NullTranslationProvider);

        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $vacancy = $this->makeVacancy($company);

        $this->actingAs($hr)
            ->withSession(['language' => 'ru'])
            ->put("/employer/vacancies/{$vacancy->id}", [
                'title' => 'Senior QA Engineer',
                'description' => 'Test the platform end to end.',
            ])
            ->assertRedirect();

        $vacancy->refresh();
        $this->assertSame('Senior QA Engineer', $vacancy->title);
        $this->assertSame('Test the platform end to end.', $vacancy->description);
        $this->assertSame(0, ContentTranslation::query()->count());
    }
}

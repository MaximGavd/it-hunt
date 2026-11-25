<?php

namespace Tests\Feature;

use App\Models\Application;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 005 US3 T036: server-generated messages on the signed-in surfaces use
 * the active language (FR-405, FR-441) while values users entered are left
 * exactly as stored (FR-442).
 *
 * The real ro catalogue is filled later (T038), so a few Romanian lines are
 * injected into the translator for these tests only; `lang/` is never written.
 */
class SignedInLocalizationTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private string $fixtureLang;

    protected function setUp(): void
    {
        parent::setUp();

        $this->fixtureLang = sys_get_temp_dir().'/signed-in-localization-test-'.uniqid();
        File::ensureDirectoryExists($this->fixtureLang);
        File::put($this->fixtureLang.'/ro.json', json_encode([
            'Profile saved.' => 'Profilul a fost salvat.',
            'Company saved.' => 'Compania a fost salvată.',
            'Templates saved.' => 'Șabloanele au fost salvate.',
            'Vacancy updated.' => 'Postul a fost actualizat.',
            'Vacancy published.' => 'Postul a fost publicat.',
            'Note added.' => 'Notița a fost adăugată.',
            'Interview invitation sent.' => 'Invitația la interviu a fost trimisă.',
            'Application moved to screening.' => 'Candidatura a fost mutată la preselecție.',
            'Candidate declined and notified respectfully.' => 'Candidatul a fost refuzat și notificat respectuos.',
            'Company must be verified before publishing vacancies.' => 'Compania trebuie verificată înainte de publicarea posturilor.',
            ':name (guest)' => ':name (oaspete)',
        ]));
        app('translator')->addJsonPath($this->fixtureLang);

        app('translator')->addLines([
            'validation.required' => 'Câmpul :attribute este obligatoriu.',
            'validation.attributes.title' => 'titlu',
            'validation.attributes.description' => 'descriere',
            'validation.attributes.name' => 'nume',
        ], 'ro');
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->fixtureLang);

        parent::tearDown();
    }

    public function test_vacancy_form_validation_errors_and_attribute_names_are_romanian_with_ro_active(): void
    {
        $hr = $this->makeHr($this->makeCompany());

        $this->actingAs($hr)
            ->withSession(['language' => 'ro'])
            ->post('/employer/vacancies', ['title' => '', 'description' => ''])
            ->assertSessionHasErrors([
                'title' => 'Câmpul titlu este obligatoriu.',
                'description' => 'Câmpul descriere este obligatoriu.',
            ]);
    }

    public function test_company_validation_error_uses_the_attribute_name_in_the_active_language(): void
    {
        $hr = $this->makeHr($this->makeCompany());

        $this->actingAs($hr)
            ->withSession(['language' => 'ro'])
            ->post('/employer/company', ['name' => ''])
            ->assertSessionHasErrors(['name' => 'Câmpul nume este obligatoriu.']);
    }

    public function test_english_validation_messages_are_unchanged_by_the_attribute_entries(): void
    {
        $hr = $this->makeHr($this->makeCompany());

        $this->actingAs($hr)
            ->post('/employer/vacancies', ['title' => '', 'description' => ''])
            ->assertSessionHasErrors([
                'title' => 'The title field is required.',
                'description' => 'The description field is required.',
            ]);
    }

    public function test_flash_messages_follow_the_active_language_and_fall_back_to_english(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $vacancy = $this->makeVacancy($company, ['status' => 'draft']);

        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->post('/employer/company', ['name' => 'Acme'])
            ->assertSessionHas('success', 'Compania a fost salvată.');

        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->put("/employer/vacancies/{$vacancy->id}", ['title' => 'T', 'description' => 'D'])
            ->assertSessionHas('success', 'Postul a fost actualizat.');

        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->post("/employer/vacancies/{$vacancy->id}/publish")
            ->assertSessionHas('success', 'Postul a fost publicat.');

        // A key with no ro entry shows the English text, never the key's identifier.
        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->post("/employer/vacancies/{$vacancy->id}/close")
            ->assertSessionHas('success', 'Vacancy closed.');

        $this->actingAs($hr)->withSession(['language' => 'en'])
            ->put("/employer/vacancies/{$vacancy->id}", ['title' => 'T', 'description' => 'D'])
            ->assertSessionHas('success', 'Vacancy updated.');
    }

    public function test_the_publish_gate_message_is_translated(): void
    {
        $company = $this->makeCompany(verified: false);
        $hr = $this->makeHr($company);
        $vacancy = $this->makeVacancy($company, ['status' => 'draft']);

        $this->withoutExceptionHandling();

        try {
            $this->actingAs($hr)->withSession(['language' => 'ro'])
                ->post("/employer/vacancies/{$vacancy->id}/publish");
            $this->fail('An unverified company must not publish.');
        } catch (HttpException $e) {
            $this->assertSame(403, $e->getStatusCode());
            $this->assertSame('Compania trebuie verificată înainte de publicarea posturilor.', $e->getMessage());
        }
    }

    public function test_talent_profile_template_and_note_flashes_are_translated(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $candidate = $this->makeCandidate();
        $vacancy = $this->makeVacancy($company);
        $application = Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $candidate->candidateProfile->id,
            'stage' => 'applied',
        ]);

        $this->actingAs($candidate)->withSession(['language' => 'ro'])
            ->put('/profile', ['headline' => 'Developer'])
            ->assertSessionHas('success', 'Profilul a fost salvat.');

        $template = $company->responseTemplates()->first();
        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->put('/employer/templates', ['templates' => [['id' => $template->id, 'subject' => 'S', 'body' => 'B']]])
            ->assertSessionHas('success', 'Șabloanele au fost salvate.');

        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->post("/applications/{$application->id}/notes", ['body' => 'Strong React skills'])
            ->assertSessionHas('success', 'Notița a fost adăugată.');
    }

    public function test_stage_action_flashes_use_one_translatable_sentence_per_outcome(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $candidate = $this->makeCandidate();
        $vacancy = $this->makeVacancy($company);
        $application = Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $candidate->candidateProfile->id,
            'stage' => 'applied',
        ]);

        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->post("/applications/{$application->id}/action", ['action' => 'advance'])
            ->assertSessionHas('success', 'Candidatura a fost mutată la preselecție.');

        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->post("/applications/{$application->id}/action", ['action' => 'invite'])
            ->assertSessionHas('success', 'Invitația la interviu a fost trimisă.');

        $this->actingAs($hr)->withSession(['language' => 'ro'])
            ->post("/applications/{$application->id}/action", ['action' => 'reject'])
            ->assertSessionHas('success', 'Candidatul a fost refuzat și notificat respectuos.');

        $this->actingAs($hr)->withSession(['language' => 'en'])
            ->post("/applications/{$application->id}/action", ['action' => 'request_info'])
            ->assertSessionHas('success', 'Information request sent.');
    }

    public function test_pipeline_leaves_entered_values_as_stored_and_translates_only_the_guest_marker(): void
    {
        $company = $this->makeCompany();
        $hr = $this->makeHr($company);
        $vacancy = $this->makeVacancy($company, ['title' => 'Frontend Engineer']);
        $candidate = $this->makeCandidate(['headline' => 'Senior React Developer', 'skills' => ['React', 'TypeScript']]);

        Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $candidate->candidateProfile->id,
            'stage' => 'applied',
            'cover_note' => 'Salut, sunt interesat.',
        ]);
        Application::create([
            'vacancy_id' => $vacancy->id,
            'guest_name' => 'Ion Popescu',
            'guest_email' => 'ion@example.com',
            'stage' => 'applied',
        ]);

        $this->actingAs($hr)
            ->withSession(['language' => 'ro'])
            ->get("/employer/vacancies/{$vacancy->id}/pipeline")
            ->assertInertia(fn (Assert $page) => $page
                ->component('hr/pipeline')
                ->where('vacancy.title', 'Frontend Engineer')
                ->where('applicants', fn ($applicants) => collect($applicants)->pluck('name')->contains('Ion Popescu (oaspete)')
                    && collect($applicants)->pluck('headline')->contains('Senior React Developer')
                    && collect($applicants)->pluck('cover_note')->contains('Salut, sunt interesat.')
                    && collect($applicants)->pluck('technologies')->flatten()->contains('React'))
            );
    }

    public function test_the_talent_profile_form_receives_stored_values_unchanged_with_ru_active(): void
    {
        $candidate = $this->makeCandidate(['headline' => 'Senior React Developer', 'bio' => 'I build UIs.', 'skills' => ['React', 'Go']]);

        $this->actingAs($candidate)
            ->withSession(['language' => 'ru'])
            ->get('/profile')
            ->assertInertia(fn (Assert $page) => $page
                ->component('candidate/profile')
                ->where('locale', 'ru')
                ->where('profile.headline', 'Senior React Developer')
                ->where('profile.bio', 'I build UIs.')
                ->where('profile.skills', ['React', 'Go'])
            );
    }
}

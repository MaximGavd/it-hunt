<?php

namespace Database\Seeders;

use App\Models\Application;
use App\Models\CandidateProfile;
use App\Models\Company;
use App\Models\CompanyMember;
use App\Models\User;
use App\Models\Vacancy;
use App\Services\Ai\AiMatchingService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Demo data for local development (spec 001 T016): users in all four roles,
 * candidate profiles, vacancies across stacks/seniority, and applications
 * (registered + guest) scored via the bound matcher.
 */
class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        // --- Users, one per role -------------------------------------------------
        $admin = User::factory()->create([
            'name' => 'Admin', 'email' => 'admin@it-hunt.md', 'role' => User::ROLE_ADMIN,
        ]);
        $employer = User::factory()->create([
            'name' => 'Elena HR', 'email' => 'hr@maib.md', 'role' => User::ROLE_HR,
        ]);
        $candidateUser = User::factory()->create([
            'name' => 'Ion Frontend', 'email' => 'ion@dev.md', 'role' => User::ROLE_CANDIDATE,
        ]);
        $candidateUser2 = User::factory()->create([
            'name' => 'Maria Backend', 'email' => 'maria@dev.md', 'role' => User::ROLE_CANDIDATE,
        ]);

        // --- Companies (extend the legacy-seeded ones) ---------------------------
        $companies = Company::all();
        foreach ($companies as $company) {
            $company->update([
                'slug' => Str::slug($company->name),
                'description' => $company->name.' — IT company in Moldova.',
                'size' => '11-50',
                'verification_status' => 'verified',
                'verified_at' => now(),
            ]);
        }

        $maib = Company::where('name', 'MAIB')->first() ?? $companies->first();
        CompanyMember::create([
            'company_id' => $maib->id, 'user_id' => $employer->id, 'member_role' => 'owner',
        ]);

        // --- Candidate profiles ---------------------------------------------------
        $ion = CandidateProfile::create([
            'user_id' => $candidateUser->id,
            'headline' => 'Frontend Developer (React/TypeScript)',
            'seniority' => 'mid',
            'years_experience' => 4,
            'skills' => ['React', 'TypeScript', 'Next.js', 'CSS'],
            'technologies' => ['React', 'Next.js', 'Vite'],
            'languages' => ['Romanian', 'English'],
            'work_type' => 'remote',
            'salary_min' => 1800, 'salary_max' => 2600,
        ]);

        $maria = CandidateProfile::create([
            'user_id' => $candidateUser2->id,
            'headline' => 'Backend Developer (PHP/Laravel)',
            'seniority' => 'senior',
            'years_experience' => 7,
            'skills' => ['PHP', 'Laravel', 'MySQL', 'Docker'],
            'technologies' => ['Laravel', 'PostgreSQL', 'Redis'],
            'languages' => ['Romanian', 'Russian', 'English'],
            'work_type' => 'hybrid',
            'salary_min' => 2500, 'salary_max' => 3500,
        ]);

        // --- Vacancies across stacks/seniority ------------------------------------
        $vacancyData = [
            ['Frontend Engineer', 'senior', ['React', 'TypeScript'], ['React', 'Next.js'], 2000, 3200],
            ['JavaScript Engineer', 'mid', ['JavaScript', 'React'], ['React', 'Vite'], 1500, 2400],
            ['Backend Developer (PHP)', 'senior', ['PHP', 'Laravel', 'MySQL'], ['Laravel', 'Redis'], 2200, 3400],
            ['DevOps Engineer', 'mid', ['Docker', 'Kubernetes', 'CI/CD'], ['AWS', 'Terraform'], 2400, 3600],
            ['QA Automation Engineer', 'junior', ['Playwright', 'TypeScript'], ['Playwright'], 900, 1500],
        ];

        $vacancies = collect($vacancyData)->map(function ($row, $i) use ($companies) {
            [$title, $seniority, $skills, $tech, $min, $max] = $row;
            $company = $companies[$i % $companies->count()];

            return Vacancy::create([
                'company_id' => $company->id,
                'slug' => Str::slug($title.'-'.$company->name),
                'title' => $title,
                'description' => "We are hiring a {$title} ({$seniority}). Stack: ".implode(', ', $skills).'.',
                'required_skills' => $skills,
                'technologies' => $tech,
                'seniority' => $seniority,
                'languages' => ['English'],
                'salary_min' => $min, 'salary_max' => $max, 'currency' => 'EUR',
                'work_type' => ['remote', 'hybrid', 'office'][$i % 3],
                'employment_type' => 'full',
                'location' => 'Chișinău',
                'status' => 'published',
                'published_at' => now()->subDays($i),
            ]);
        });

        // --- Applications: registered + guest, scored synchronously ---------------
        $matcher = app(AiMatchingService::class);

        $apply = function (Vacancy $vacancy, ?CandidateProfile $profile, ?array $guest = null) use ($matcher) {
            $application = Application::create([
                'vacancy_id' => $vacancy->id,
                'candidate_profile_id' => $profile?->id,
                'guest_email' => $guest['email'] ?? null,
                'guest_name' => $guest['name'] ?? null,
                'stage' => 'applied',
            ]);

            $result = $profile !== null
                ? $matcher->score($vacancy, $profile)
                : $matcher->scoreText($vacancy, $guest['resume_text'] ?? '');

            $application->update([
                'ai_match_score' => $result->score,
                'ai_category' => $result->category,
                'ai_factors' => $result->factors,
                'ai_scored_at' => now(),
                'is_ai_scored' => $result->isAiScored,
            ]);

            return $application;
        };

        $apply($vacancies[0], $ion);    // Ion -> Frontend Engineer
        $apply($vacancies[1], $ion);    // Ion -> JavaScript Engineer
        $apply($vacancies[2], $maria);  // Maria -> Backend PHP

        $apply($vacancies[0], null, [   // Guest application (FR-007a)
            'email' => 'guest@applicant.md',
            'name' => 'Guest Dev',
            'resume_text' => 'React and TypeScript developer, 3 years of experience, English B2.',
        ]);
    }
}

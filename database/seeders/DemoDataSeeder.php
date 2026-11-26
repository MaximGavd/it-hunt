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
use Illuminate\Support\Collection;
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
            'work_types' => ['remote', 'hybrid'],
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
            'work_types' => ['hybrid', 'office'],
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

        $this->seedMultilingualVacancies($companies);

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

    /**
     * Vacancies written in English, Romanian and Russian for the automatic
     * translation demo (spec 005, quickstart steps 4-6). The Romanian backend
     * role carries an email, a phone number and a URL so the masking step
     * (quickstart step 7) has contacts to protect. Keyed by slug, so running
     * the seeder again updates these rows instead of duplicating them.
     *
     * @param  Collection<int, Company>  $companies
     */
    private function seedMultilingualVacancies(Collection $companies): void
    {
        $company = fn (string $name) => $companies->firstWhere('name', $name) ?? $companies->first();

        $rows = [
            // English
            [
                'company' => 'B-pay', 'slug' => 'senior-react-developer-en', 'title' => 'Senior React Developer',
                'seniority' => 'senior', 'skills' => ['React', 'TypeScript'], 'tech' => ['React', 'Next.js', 'Vite'],
                'salary' => [2800, 3800], 'work_type' => 'remote', 'age' => 0,
                'description' => "We are looking for a Senior React Developer to build the web payments dashboard used by thousands of merchants.\n\n"
                    ."What you will do:\n"
                    ."- Design and ship features in React and TypeScript\n"
                    ."- Review code and mentor mid-level engineers\n"
                    ."- Work with product and design on accessible, fast interfaces\n\n"
                    ."What we expect:\n"
                    ."- 5+ years of frontend experience\n"
                    ."- Strong testing habits (Vitest, Playwright)\n"
                    .'- Good written English',
            ],
            // Romanian, with contacts to mask
            [
                'company' => 'MAIB', 'slug' => 'dezvoltator-backend-php-laravel-ro', 'title' => 'Dezvoltator Backend PHP/Laravel (Senior)',
                'seniority' => 'senior', 'skills' => ['PHP', 'Laravel', 'PostgreSQL'], 'tech' => ['Laravel', 'PostgreSQL', 'Redis'],
                'salary' => [2500, 3600], 'work_type' => 'hybrid', 'age' => 1,
                'description' => "Căutăm un dezvoltator backend cu experiență, care să construiască și să mențină serviciile noastre de plăți online în PHP și Laravel.\n\n"
                    ."Responsabilități:\n"
                    ."- Dezvoltarea de API-uri REST sigure și bine testate\n"
                    ."- Optimizarea interogărilor PostgreSQL\n"
                    ."- Participarea la code review și la planificarea sprinturilor\n\n"
                    ."Cerințe:\n"
                    ."- Minimum 5 ani de experiență cu PHP și Laravel\n"
                    ."- Cunoștințe de Docker și CI/CD\n"
                    ."- Engleza nivel B2\n\n"
                    .'Trimite CV-ul la cariere@maib.md sau sună la +373 22 123 456. Detalii pe https://maib.md/cariere.',
            ],
            [
                'company' => 'Backages-it', 'slug' => 'inginer-qa-automatizare-ro', 'title' => 'Inginer QA Automatizare',
                'seniority' => 'mid', 'skills' => ['Playwright', 'TypeScript'], 'tech' => ['Playwright', 'GitHub Actions'],
                'salary' => [1400, 2200], 'work_type' => 'office', 'age' => 2,
                'description' => "Echipa noastră caută un inginer QA care să automatizeze testele end-to-end pentru aplicațiile web ale clienților.\n\n"
                    ."Vei lucra cu:\n"
                    ."- Playwright și TypeScript\n"
                    ."- Pipeline-uri GitHub Actions\n"
                    ."- Testarea API-urilor și a accesibilității\n\n"
                    .'Oferim un colectiv prietenos, program flexibil și training plătit.',
            ],
            // Russian
            [
                'company' => 'it-hunt', 'slug' => 'devops-inzhener-ru', 'title' => 'DevOps-инженер (Kubernetes)',
                'seniority' => 'mid', 'skills' => ['Docker', 'Kubernetes', 'CI/CD'], 'tech' => ['AWS', 'Terraform', 'Kubernetes'],
                'salary' => [2400, 3400], 'work_type' => 'remote', 'age' => 3,
                'description' => "Мы ищем DevOps-инженера, который будет развивать инфраструктуру нашей платформы подбора IT-специалистов.\n\n"
                    ."Задачи:\n"
                    ."- Поддержка кластеров Kubernetes в AWS\n"
                    ."- Автоматизация развёртывания с помощью Terraform и CI/CD\n"
                    ."- Мониторинг, алерты и разбор инцидентов\n\n"
                    ."Требования:\n"
                    ."- Опыт работы с Docker и Kubernetes от 3 лет\n"
                    ."- Понимание принципов безопасности облачных систем\n"
                    .'- Умение работать в распределённой команде',
            ],
        ];

        foreach ($rows as $row) {
            Vacancy::updateOrCreate(['slug' => $row['slug']], [
                'company_id' => $company($row['company'])->id,
                'title' => $row['title'],
                'description' => $row['description'],
                'required_skills' => $row['skills'],
                'technologies' => $row['tech'],
                'seniority' => $row['seniority'],
                'languages' => ['English'],
                'salary_min' => $row['salary'][0], 'salary_max' => $row['salary'][1], 'currency' => 'EUR',
                'work_type' => $row['work_type'],
                'employment_type' => 'full',
                'location' => 'Chișinău',
                'status' => 'published',
                'published_at' => now()->subDays($row['age']),
            ]);
        }
    }
}

<?php

namespace Tests\Concerns;

use App\Models\CandidateProfile;
use App\Models\Company;
use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Support\Str;

trait BuildsHiringScenario
{
    protected function makeCompany(bool $verified = true, string $name = 'Acme'): Company
    {
        $company = Company::create([
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::random(4),
            'verification_status' => $verified ? 'verified' : 'pending',
            'verified_at' => $verified ? now() : null,
        ]);

        $company->ensureDefaultTemplates();

        return $company;
    }

    protected function makeHr(Company $company, string $role = 'hr'): User
    {
        $user = User::factory()->create(['role' => $role]);
        $company->members()->create(['user_id' => $user->id, 'member_role' => 'hr']);

        return $user;
    }

    protected function makeCandidate(array $profile = []): User
    {
        $user = User::factory()->create(['role' => 'candidate']);

        CandidateProfile::create(array_merge([
            'user_id' => $user->id,
            'headline' => 'Developer',
            'seniority' => 'mid',
            'years_experience' => 3,
            'skills' => ['React', 'TypeScript'],
            'technologies' => ['React'],
            'languages' => ['English'],
        ], $profile));

        return $user;
    }

    protected function makeVacancy(Company $company, array $attributes = []): Vacancy
    {
        return Vacancy::create(array_merge([
            'company_id' => $company->id,
            'slug' => 'vacancy-'.Str::random(8),
            'title' => 'Frontend Engineer',
            'description' => 'Build UIs with React and TypeScript.',
            'required_skills' => ['React', 'TypeScript'],
            'technologies' => ['React'],
            'seniority' => 'mid',
            'languages' => ['English'],
            'status' => 'published',
            'published_at' => now(),
        ], $attributes));
    }
}

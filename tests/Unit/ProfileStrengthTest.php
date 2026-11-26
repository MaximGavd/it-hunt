<?php

namespace Tests\Unit;

use App\Models\CandidateProfile;
use App\Services\Profile\ProfileStrength;
use PHPUnit\Framework\TestCase;

/**
 * Spec 016 T005: profile strength is the percent of six fields filled, equal weight.
 */
class ProfileStrengthTest extends TestCase
{
    /** @var array<string, mixed> */
    private const FULL = [
        'headline' => 'Frontend Developer',
        'preferred_locations' => ['Chisinau'],
        'skills' => ['React'],
        'years_experience' => 4,
        'salary_min' => 2000,
        'github_url' => 'https://github.com/example',
    ];

    private function percent(array $attributes): int
    {
        return ProfileStrength::percent(new CandidateProfile($attributes));
    }

    public function test_no_profile_is_zero(): void
    {
        $this->assertSame(0, ProfileStrength::percent(null));
        $this->assertSame(0, $this->percent([]));
    }

    public function test_all_six_fields_is_one_hundred(): void
    {
        $this->assertSame(100, $this->percent(self::FULL));
    }

    public function test_each_field_is_worth_the_same(): void
    {
        $this->assertSame(17, $this->percent(['headline' => 'Dev']));
        $this->assertSame(33, $this->percent(['headline' => 'Dev', 'skills' => ['PHP']]));
        $this->assertSame(50, $this->percent(['headline' => 'Dev', 'skills' => ['PHP'], 'years_experience' => 2]));
        $this->assertSame(67, $this->percent(array_slice(self::FULL, 0, 4)));
        $this->assertSame(83, $this->percent(array_slice(self::FULL, 0, 5)));
    }

    public function test_blank_values_do_not_count(): void
    {
        $this->assertSame(0, $this->percent([
            'headline' => '   ',
            'preferred_locations' => ['', '  '],
            'skills' => [],
            'years_experience' => null,
            'salary_min' => null,
            'salary_max' => null,
            'github_url' => '',
            'linkedin_url' => ' ',
            'portfolio_url' => null,
        ]));
    }

    public function test_zero_years_of_experience_counts_as_filled(): void
    {
        $this->assertSame(17, $this->percent(['years_experience' => 0]));
    }

    public function test_either_salary_bound_is_a_salary_figure(): void
    {
        $this->assertSame(17, $this->percent(['salary_min' => 1500]));
        $this->assertSame(17, $this->percent(['salary_max' => 3000]));
        $this->assertSame(0, $this->percent(['salary_min' => 0, 'salary_max' => 0]));
    }

    public function test_any_one_link_counts_and_several_count_once(): void
    {
        $this->assertSame(17, $this->percent(['github_url' => 'https://github.com/a']));
        $this->assertSame(17, $this->percent(['linkedin_url' => 'https://linkedin.com/in/a']));
        $this->assertSame(17, $this->percent(['portfolio_url' => 'https://a.dev']));
        $this->assertSame(17, $this->percent([
            'github_url' => 'https://github.com/a',
            'linkedin_url' => 'https://linkedin.com/in/a',
            'portfolio_url' => 'https://a.dev',
        ]));
    }

    public function test_fields_outside_the_six_do_not_change_the_score(): void
    {
        $this->assertSame(0, $this->percent([
            'bio' => 'Long bio',
            'seniority' => 'senior',
            'technologies' => ['Docker'],
            'languages' => ['English'],
            'work_types' => ['remote', 'hybrid'],
        ]));
    }
}

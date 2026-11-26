<?php

namespace App\Services\Profile;

use App\Models\CandidateProfile;

/**
 * Profile strength (spec 016 T005): the percent of six fields that are filled, equal weight.
 *
 * Headline, location (the profile's preferred locations), skills, years of experience,
 * a salary figure (either bound) and a link (GitHub, LinkedIn or portfolio).
 */
class ProfileStrength
{
    public const FIELDS = ['headline', 'location', 'skills', 'years_experience', 'salary', 'link'];

    public static function percent(?CandidateProfile $profile): int
    {
        if ($profile === null) {
            return 0;
        }

        $filled = count(array_filter(self::filled($profile)));

        return (int) round($filled / count(self::FIELDS) * 100);
    }

    /**
     * @return array<string, bool> field name => filled
     */
    public static function filled(CandidateProfile $profile): array
    {
        return [
            'headline' => self::text($profile->headline),
            'location' => self::anyText($profile->preferred_locations),
            'skills' => self::anyText($profile->skills),
            'years_experience' => $profile->years_experience !== null,
            'salary' => (int) $profile->salary_min > 0 || (int) $profile->salary_max > 0,
            'link' => self::anyText([$profile->github_url, $profile->linkedin_url, $profile->portfolio_url]),
        ];
    }

    private static function text(mixed $value): bool
    {
        return is_string($value) && trim($value) !== '';
    }

    private static function anyText(mixed $values): bool
    {
        return is_array($values) && array_filter($values, self::text(...)) !== [];
    }
}

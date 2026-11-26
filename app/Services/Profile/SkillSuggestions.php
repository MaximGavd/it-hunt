<?php

namespace App\Services\Profile;

use App\Models\Vacancy;

/**
 * Skill suggestions (spec 016 T006): the skills most often required by published vacancies,
 * minus those already on the profile. Plain counting, no model, no personal data.
 */
class SkillSuggestions
{
    public const LIMIT = 8;

    /**
     * @param  array<int, mixed>  $have  skills already on the profile
     * @return list<string>
     */
    public static function for(array $have, int $limit = self::LIMIT): array
    {
        $excluded = [];
        foreach ($have as $skill) {
            if (is_string($skill) && trim($skill) !== '') {
                $excluded[mb_strtolower(trim($skill))] = true;
            }
        }

        // key => total count, and per key a count of each spelling to show the most common one.
        $counts = [];
        $spellings = [];

        foreach (Vacancy::query()->where('status', 'published')->pluck('required_skills') as $skills) {
            $seen = [];
            foreach (is_array($skills) ? $skills : [] as $skill) {
                if (! is_string($skill) || trim($skill) === '') {
                    continue;
                }
                $skill = trim($skill);
                $key = mb_strtolower($skill);
                if (isset($excluded[$key]) || isset($seen[$key])) {
                    continue;
                }
                $seen[$key] = true;
                $counts[$key] = ($counts[$key] ?? 0) + 1;
                $spellings[$key][$skill] = ($spellings[$key][$skill] ?? 0) + 1;
            }
        }

        // Most vacancies first, then alphabetical so the order is stable.
        uksort($counts, fn (string $a, string $b): int => [$counts[$b], $a] <=> [$counts[$a], $b]);

        $names = [];
        foreach (array_slice(array_keys($counts), 0, $limit) as $key) {
            $options = $spellings[$key];
            uksort($options, fn (string $a, string $b): int => [$options[$b], $a] <=> [$options[$a], $b]);
            $names[] = (string) array_key_first($options);
        }

        return $names;
    }
}

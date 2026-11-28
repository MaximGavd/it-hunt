<?php

namespace App\Services\Matching;

use App\Models\CandidateProfile;
use App\Models\Vacancy;

/**
 * Compares the pilot vacancy terms with what a candidate actually saved (spec 028 AC-4).
 *
 * Every condition lands in exactly one group:
 *  - `matched`    the vacancy states it, the profile states a value, and they are compatible;
 *  - `mismatched` both are stated and they are not compatible (shown neutrally, never as unknown);
 *  - `clarify`    something needed to decide is missing: the vacancy does not state it
 *                 (`vacancy_unstated`), the profile has no value (`profile_unstated`), or
 *                 the profile has no field that could hold the answer (`profile_unknown`).
 *
 * Only fields that exist on the profile are compared: work types, languages and salary expectation
 * figures. The profile has no residency, so work from Moldova always needs clarification, and the
 * salary expectation has no currency, period or tax basis, so it is never compared with the vacancy
 * range. Nothing is guessed: a missing value never counts as a match or a mismatch.
 *
 * This is deterministic and never reaches a model. The result is meant for the signed-in candidate
 * only; callers must not pass it to guests.
 */
class VacancyConditions
{
    public const MATCHED = 'matched';

    public const MISMATCHED = 'mismatched';

    public const CLARIFY = 'clarify';

    /**
     * @return array{matched: list<array<string, mixed>>, mismatched: list<array<string, mixed>>, clarify: list<array<string, mixed>>}
     */
    public function evaluate(Vacancy $vacancy, CandidateProfile $profile): array
    {
        $terms = $vacancy->termsBlock();
        $workTypes = $this->workTypes($profile);

        $conditions = [
            $this->workType($vacancy->work_type, $workTypes),
            $this->officeDays($terms['office_days'], $workTypes),
            $this->workFromMoldova($terms['work_from_moldova']),
            $this->languages('team_languages', $terms['team_languages'], $profile->languages),
            $this->languages('interview_languages', $terms['interview_languages'], $profile->languages),
            $this->salary($vacancy, $profile),
        ];

        $groups = [self::MATCHED => [], self::MISMATCHED => [], self::CLARIFY => []];
        foreach ($conditions as $condition) {
            $groups[$condition['status']][] = $condition;
        }

        return $groups;
    }

    /** @return list<string> */
    private function workTypes(CandidateProfile $profile): array
    {
        return array_values(array_intersect(['remote', 'hybrid', 'office'], (array) ($profile->work_types ?? [])));
    }

    /**
     * @param  list<string>  $workTypes
     * @return array<string, mixed>
     */
    private function workType(?string $vacancyWorkType, array $workTypes): array
    {
        $vacancy = in_array($vacancyWorkType, ['remote', 'hybrid', 'office'], true) ? $vacancyWorkType : null;

        if ($vacancy === null) {
            return $this->clarify('work_type', null, $workTypes ?: null, 'vacancy_unstated');
        }
        if ($workTypes === []) {
            return $this->clarify('work_type', $vacancy, null, 'profile_unstated');
        }

        return $this->decided('work_type', in_array($vacancy, $workTypes, true), $vacancy, $workTypes);
    }

    /**
     * No office days suits a candidate who wants remote work; one or more suit one who wants hybrid
     * or office work. Anything else is a difference the candidate should see.
     *
     * @param  list<string>  $workTypes
     * @return array<string, mixed>
     */
    private function officeDays(?int $days, array $workTypes): array
    {
        if ($days === null) {
            return $this->clarify('office_days', null, $workTypes ?: null, 'vacancy_unstated');
        }
        if ($workTypes === []) {
            return $this->clarify('office_days', $days, null, 'profile_unstated');
        }

        $compatible = $days === 0
            ? in_array('remote', $workTypes, true)
            : (in_array('hybrid', $workTypes, true) || in_array('office', $workTypes, true));

        return $this->decided('office_days', $compatible, $days, $workTypes);
    }

    /**
     * The profile stores no residency or work authorisation, so this can never be decided here.
     *
     * @return array<string, mixed>
     */
    private function workFromMoldova(?bool $permitted): array
    {
        return $this->clarify('work_from_moldova', $permitted, null, $permitted === null ? 'vacancy_unstated' : 'profile_unknown');
    }

    /**
     * A candidate fits when at least one of the vacancy's languages is on the profile
     * (case-insensitive). A list the profile left empty is unknown, not a mismatch.
     *
     * @param  list<string>|null  $wanted
     * @return array<string, mixed>
     */
    private function languages(string $id, ?array $wanted, mixed $spoken): array
    {
        $own = array_values(array_filter(
            array_map(fn ($language) => trim((string) $language), (array) ($spoken ?? [])),
            fn (string $language) => $language !== '',
        ));

        if ($wanted === null) {
            return $this->clarify($id, null, $own ?: null, 'vacancy_unstated');
        }
        if ($own === []) {
            return $this->clarify($id, $wanted, null, 'profile_unstated');
        }

        $key = fn (string $language): string => mb_strtolower(trim($language));
        $shared = array_intersect(array_map($key, $wanted), array_map($key, $own));

        return $this->decided($id, $shared !== [], $wanted, $own);
    }

    /**
     * The saved expectation is bare numbers with no currency, period or tax basis, so it cannot be
     * compared with a published range; the condition always needs clarification.
     *
     * @return array<string, mixed>
     */
    private function salary(Vacancy $vacancy, CandidateProfile $profile): array
    {
        if ($vacancy->salaryOriginalBlock() === null) {
            return $this->clarify('salary', null, null, 'vacancy_unstated');
        }

        $hasExpectation = $profile->salary_min !== null || $profile->salary_max !== null;

        return $this->clarify('salary', null, null, $hasExpectation ? 'profile_unknown' : 'profile_unstated');
    }

    /**
     * @param  array<int, string>|int|string|null  $vacancy
     * @param  list<string>|null  $profile
     * @return array<string, mixed>
     */
    private function decided(string $id, bool $compatible, mixed $vacancy, mixed $profile): array
    {
        return [
            'id' => $id,
            'status' => $compatible ? self::MATCHED : self::MISMATCHED,
            'vacancy' => $vacancy,
            'profile' => $profile,
            'reason' => null,
        ];
    }

    /** @return array<string, mixed> */
    private function clarify(string $id, mixed $vacancy, mixed $profile, string $reason): array
    {
        return ['id' => $id, 'status' => self::CLARIFY, 'vacancy' => $vacancy, 'profile' => $profile, 'reason' => $reason];
    }
}

<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use App\Jobs\ScoreApplication;
use App\Models\Application;
use App\Models\CandidateProfile;
use App\Models\Vacancy;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;

/**
 * Apply to a vacancy: POST /vacancies/{vacancy}/apply (spec 001 T024/T026).
 * Supports registered candidates AND guests (email + resume, FR-007/FR-007a).
 * Messages shown on the vacancy page use the active language (spec 005, FR-405).
 */
class ApplicationController extends Controller
{
    public function store(Request $request, Vacancy $vacancy): RedirectResponse
    {
        if ($vacancy->status !== 'published') {
            return back()->withErrors(['apply' => __('This vacancy is no longer accepting applications.')]);
        }

        $user = $request->user();

        if ($user !== null && $user->isCandidate()) {
            return $this->applyAsCandidate($request, $vacancy);
        }

        if ($user !== null) {
            return back()->withErrors(['apply' => __('Employer accounts cannot apply to vacancies.')]);
        }

        return $this->applyAsGuest($request, $vacancy);
    }

    private function applyAsCandidate(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $validated = $request->validate([
            'cover_note' => ['nullable', 'string', 'max:2000'],
        ]);

        $profile = CandidateProfile::firstOrCreate(
            ['user_id' => $request->user()->id],
            ['headline' => $request->user()->name],
        );

        $duplicate = Application::where('vacancy_id', $vacancy->id)
            ->where('candidate_profile_id', $profile->id)
            ->exists();

        if ($duplicate) {
            return back()->withErrors(['apply' => __('You have already applied to this vacancy.')]);
        }

        $application = Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => $profile->id,
            'stage' => 'applied',
            'locale' => App::getLocale(), // language active at submit time (FR-451)
            'cover_note' => $validated['cover_note'] ?? null,
        ]);

        ScoreApplication::dispatch($application);

        return back()->with('success', __('Application submitted. Good luck!'));
    }

    private function applyAsGuest(Request $request, Vacancy $vacancy): RedirectResponse
    {
        $validated = $request->validate([
            'guest_name' => ['required', 'string', 'max:120'],
            'guest_email' => ['required', 'email', 'max:255'],
            'resume' => ['required', 'file', 'mimes:pdf,doc,docx,txt', 'max:5120'],
            'cover_note' => ['nullable', 'string', 'max:2000'],
        ]);

        $duplicate = Application::where('vacancy_id', $vacancy->id)
            ->where('guest_email', $validated['guest_email'])
            ->exists();

        if ($duplicate) {
            return back()->withErrors(['guest_email' => __('An application with this email already exists for this vacancy.')]);
        }

        $path = $request->file('resume')->store('resumes/guests');

        $application = Application::create([
            'vacancy_id' => $vacancy->id,
            'candidate_profile_id' => null,
            'guest_name' => $validated['guest_name'],
            'guest_email' => $validated['guest_email'],
            'guest_resume_path' => $path,
            'stage' => 'applied',
            'locale' => App::getLocale(), // language active at submit time (FR-451)
            'cover_note' => $validated['cover_note'] ?? null,
        ]);

        ScoreApplication::dispatch($application);

        return back()->with('success', __('Application submitted. The employer will contact you by email.'));
    }
}

<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Candidate's own applications with statuses (spec 001 T037/FR-008).
 */
class MyApplicationsController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()->candidateProfile;

        $applications = $profile === null ? collect() : $profile->applications()
            ->with('vacancy:id,slug,title,company_id,status', 'vacancy.company:id,name')
            ->latest()
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'stage' => $a->stage,
                'applied_at' => $a->created_at?->toDateString(),
                // The candidate's own stored score for their own application; null until scored.
                'ai_match_score' => $a->ai_match_score,
                'vacancy' => [
                    'slug' => $a->vacancy?->slug,
                    'title' => $a->vacancy?->title,
                    'status' => $a->vacancy?->status,
                    'company' => $a->vacancy?->company?->name,
                ],
            ]);

        $notifications = $request->user()->appNotifications()
            ->latest()
            ->limit(20)
            ->get(['id', 'type', 'data', 'read_at', 'created_at']);

        return Inertia::render('candidate/applications', [
            'applications' => $applications,
            'notifications' => $notifications,
        ]);
    }
}

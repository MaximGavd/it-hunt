<?php

namespace App\Http\Controllers\Hr;

use App\Http\Controllers\Controller;
use App\Models\Application;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * Internal recruiter notes on an application (spec 001 T037a, FR-027).
 * Visible to the hiring team only (returned inside the pipeline payload).
 */
class ApplicationNoteController extends Controller
{
    public function store(Request $request, Application $application): RedirectResponse
    {
        $this->authorize('manage', $application);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $application->notes()->create([
            'author_user_id' => $request->user()->id,
            'body' => $validated['body'],
        ]);

        return back()->with('success', __('Note added.'));
    }
}

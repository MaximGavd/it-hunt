<?php

namespace App\Http\Controllers\Employer;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Per-company response template management (spec 001 T036, FR-026).
 */
class TemplateController extends Controller
{
    public function edit(Request $request): Response
    {
        $company = $request->user()->companies()->first();
        $company?->ensureDefaultTemplates();

        return Inertia::render('employer/templates', [
            'templates' => $company?->responseTemplates()
                ->orderBy('type')
                ->get(['id', 'type', 'subject', 'body', 'is_default']) ?? [],
            'hasCompany' => $company !== null,
            'companyName' => $company?->name,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $company = $request->user()->companies()->firstOrFail();

        $validated = $request->validate([
            'templates' => ['required', 'array'],
            'templates.*.id' => ['required', 'integer'],
            'templates.*.subject' => ['nullable', 'string', 'max:200'],
            'templates.*.body' => ['required', 'string', 'max:5000'],
        ]);

        foreach ($validated['templates'] as $row) {
            $company->responseTemplates()
                ->where('id', $row['id'])
                ->update(['subject' => $row['subject'] ?? null, 'body' => $row['body']]);
        }

        return back()->with('success', __('Templates saved.'));
    }
}

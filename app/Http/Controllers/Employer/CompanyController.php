<?php

namespace App\Http\Controllers\Employer;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Company;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Employer company profile (spec 001 T030, FR-020/FR-021).
 */
class CompanyController extends Controller
{
    public function edit(Request $request): Response
    {
        $company = $request->user()->companies()->first();

        return Inertia::render('employer/company', [
            'company' => $company ? [
                'id' => $company->id,
                'name' => $company->name,
                'description' => $company->description,
                'size' => $company->size,
                'website' => $company->website,
                'mail' => $company->mail,
                'tel' => $company->tel,
                'logo_url' => $company->logo_path ? Storage::disk('public')->url($company->logo_path) : null,
                'verification_status' => $company->verification_status,
                'verified_at' => $company->verified_at?->toIso8601String(),
            ] : null,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:5000'],
            'size' => ['nullable', 'in:1-10,11-50,51-200,201-500,500+'],
            'website' => ['nullable', 'url', 'max:255'],
            'mail' => ['nullable', 'email', 'max:255'],
            'tel' => ['nullable', 'string', 'max:40'],
        ]);

        $user = $request->user();
        $company = $user->companies()->first();

        if ($company !== null) {
            $company->update($validated);
        } else {
            $company = Company::create($validated + [
                'slug' => $this->uniqueSlug($validated['name']),
                'verification_status' => 'pending', // admin verifies (FR-021/FR-040)
            ]);
            $company->members()->create(['user_id' => $user->id, 'member_role' => 'owner']);
            $company->ensureDefaultTemplates();

            AuditLog::record('company.created', $company, $user->id);
        }

        return back()->with('success', __('Company saved.'));
    }

    /**
     * Replace the company logo (spec 022 T004). Only a member of that company may do it;
     * type and size are checked here, not trusted from the browser.
     */
    public function logo(Request $request, Company $company): RedirectResponse
    {
        abort_unless($company->members()->where('user_id', $request->user()->id)->exists(), 403);

        $validated = $request->validate([
            'logo' => ['required', 'file', 'mimes:png,jpg,jpeg,webp', 'mimetypes:image/png,image/jpeg,image/webp', 'max:2048'],
        ]);

        $disk = Storage::disk('public');
        $old = $company->logo_path;
        $path = $validated['logo']->store('company-logos', 'public');

        $company->update(['logo_path' => $path]);

        if ($old !== null && $old !== $path) {
            $disk->delete($old);
        }

        return back()->with('success', __('Logo saved.'));
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name);
        $slug = $base;
        $i = 2;
        while (Company::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}

<?php

use App\Http\Controllers\Candidate\ApplicationController;
use App\Http\Controllers\Candidate\MyApplicationsController;
use App\Http\Controllers\Candidate\ProfileController as CandidateProfileController;
use App\Http\Controllers\Candidate\SearchController;
use App\Http\Controllers\Candidate\VacancyController as PublicVacancyController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Employer\CompanyController;
use App\Http\Controllers\Employer\TemplateController;
use App\Http\Controllers\Employer\VacancyController as EmployerVacancyController;
use App\Http\Controllers\HomePageController;
use App\Http\Controllers\Hr\ApplicationActionController;
use App\Http\Controllers\Hr\ApplicationNoteController;
use App\Http\Controllers\Hr\PipelineController;
use App\Http\Controllers\SettingsController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', [HomePageController::class, 'index'])->name('home');

// ── Public job search & vacancy pages (spec 001 US1) ─────────────────────────
Route::get('/jobs', SearchController::class)->name('search');
Route::get('/jobs/{vacancy:slug}', [PublicVacancyController::class, 'show'])->name('jobs.show');
Route::post('/vacancies/{vacancy}/apply', [ApplicationController::class, 'store'])
    ->middleware('throttle:10,1')
    ->name('jobs.apply');

// Legacy /services permanently redirects to the canonical /jobs (T005/F1).
Route::get('/services', function (Request $request) {
    $query = $request->getQueryString();

    return redirect()->to('/jobs'.($query ? '?'.$query : ''), 301);
});

Route::post('settings/popup', [SettingsController::class, 'popup'])->name('settings.popup');

Route::get('dashboard', DashboardController::class)->middleware(['auth', 'verified'])->name('dashboard');

// ── Candidate area (spec 001 US1) ─────────────────────────────────────────────
Route::middleware(['auth', 'role:candidate'])->group(function () {
    Route::get('/profile', [CandidateProfileController::class, 'edit'])->name('candidate.profile');
    Route::put('/profile', [CandidateProfileController::class, 'update'])->name('candidate.profile.update');
    Route::get('/applications', [MyApplicationsController::class, 'index'])->name('candidate.applications');
});

// ── Employer / HR area (spec 001 US2) ─────────────────────────────────────────
Route::middleware(['auth', 'role:employer,hr,admin'])->group(function () {
    Route::prefix('employer')->name('employer.')->group(function () {
        Route::get('company', [CompanyController::class, 'edit'])->name('company');
        Route::post('company', [CompanyController::class, 'store'])->name('company.store');
        Route::post('company/{company}/logo', [CompanyController::class, 'logo'])->name('company.logo');

        Route::get('templates', [TemplateController::class, 'edit'])->name('templates');
        Route::put('templates', [TemplateController::class, 'update'])->name('templates.update');

        Route::get('vacancies', [EmployerVacancyController::class, 'index'])->name('vacancies.index');
        Route::get('vacancies/create', [EmployerVacancyController::class, 'create'])->name('vacancies.create');
        Route::post('vacancies', [EmployerVacancyController::class, 'store'])->name('vacancies.store');
        Route::get('vacancies/{vacancy}/edit', [EmployerVacancyController::class, 'edit'])->name('vacancies.edit');
        Route::put('vacancies/{vacancy}', [EmployerVacancyController::class, 'update'])->name('vacancies.update');
        Route::post('vacancies/{vacancy}/publish', [EmployerVacancyController::class, 'publish'])->name('vacancies.publish');
        Route::post('vacancies/{vacancy}/close', [EmployerVacancyController::class, 'close'])->name('vacancies.close');
        Route::delete('vacancies/{vacancy}', [EmployerVacancyController::class, 'destroy'])->name('vacancies.destroy');

        Route::get('vacancies/{vacancy}/pipeline', [PipelineController::class, 'show'])->name('vacancies.pipeline');
    });

    Route::post('applications/{application}/action', [ApplicationActionController::class, 'store'])->name('applications.action');
    Route::post('applications/{application}/notes', [ApplicationNoteController::class, 'store'])->name('applications.notes.store');
});

// Unmatched URLs get the web middleware too (session, cookies, SetLocale), so the
// 404 page follows the visitor's language (spec 005, FR-403).
Route::fallback(fn () => abort(404));

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';

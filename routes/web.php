<?php

use App\Http\Controllers\HomePageController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\SettingsController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', [HomePageController::class, 'index'])->name('home');

// Canonical public job search (spec 001 T005/F1). Legacy /services permanently redirects here.
Route::get('/jobs', [SearchController::class, 'search'])->name('search');
Route::get('/services', function (Request $request) {
    $query = $request->getQueryString();

    return redirect()->to('/jobs'.($query ? '?'.$query : ''), 301);
});

Route::post('settings/popup', [SettingsController::class, 'popup'])->name('settings.popup');
Route::get('settings/popup', [SettingsController::class, 'getCookies']);

Route::get('dashboard', function () {
    return Inertia::render('dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';

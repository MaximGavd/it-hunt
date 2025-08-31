<?php

use App\Http\Controllers\HomePageController;
use App\Http\Controllers\SettingsController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\SearchController;

Route::get('/', [HomePageController::class , 'index'])->name('home');
Route::get('/services', [SearchController::class , 'search'])->name('search');
Route::post('settings/popup' , [SettingsController::class, 'popup'])->name('settings.popup');
Route::get('settings/popup' , [SettingsController::class, 'getCookies'])->name('settings.popup');

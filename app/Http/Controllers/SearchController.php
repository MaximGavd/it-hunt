<?php

namespace App\Http\Controllers;

use App\Service;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SearchController extends Controller
{
    public function search(Request $request) {

        $search = $request->input('search');

        $services = Service::with('company')->where('name', 'LIKE', "%{$search}%")->get();

        return Inertia::render('search', [
            'services' => $services,
        ]);
    }
}

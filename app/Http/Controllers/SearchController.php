<?php

namespace App\Http\Controllers;

use App\Models\Company;
use App\Models\Service;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SearchController extends Controller
{
    public function search(Request $request) {

        $search = strtolower($request->input('search'));
        
        $services = Service::with('company')->where('name', 'LIKE', "%{$search}%")->get();
        $company  = Company::with('services')->where('name' , 'LIKE', "%{$search}%")->get();
        return Inertia::render('search', [
            'services' => $services,
            'companies' => $company
        ]);
    }
}

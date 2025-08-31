<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;

class SettingsController extends Controller
{
    public function popup(Request $request)
    {
        $group = $request->input('group');        
        $title = $request->input('title');
        
        if (in_array($group, ['language', 'currency'])) {
            session([$group => $title]);
        }
    }

    public function getCookies()
    {
        print_r(session()->all());
    }
}

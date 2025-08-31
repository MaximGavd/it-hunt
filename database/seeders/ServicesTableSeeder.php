<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ServicesTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('services')->insert([
            [
                'name' => 'Full-Stack Developer',
                'description' => 'We are Hiring developer !',
                'company_id' => 1
            ],
            [
                'name' => 'Back-end Developer',
                'description' => 'We are Hiring developer !',
                'company_id' => 2
            ],
            [
                'name' => 'Front-end Developer',
                'description' => 'We are Hiring developer !',
                'company_id' => 1
            ],
            [
                'name' => 'WordPress Developer',
                'description' => 'We are Hiring developer !',
                'company_id' => 4
            ]
        ]);
    }
}

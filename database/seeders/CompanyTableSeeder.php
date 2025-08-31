<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CompanyTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('companies')->insert([
            [
                'id' => 1,
                'name' => 'Backages-it',
                'mail' => 'backstage@gmail.com',
                'tel' => '+373 000 000 1',
            ],
            [
                'id' => 2,
                'name' => 'B-pay',
                'mail' => 'b-pay@gmail.com',
                'tel' => '+373 000 000 2',
            ],
            [
                'id' => 3,
                'name' => 'MAIB',
                'mail' => 'maib@gmail.com',
                'tel' => '+373 000 000 3',
            ],
            [
                'id' => 4,
                'name' => 'it-hunt',
                'mail' => 'it-hunt@gmail.com',
                'tel' => '+373 000 000 4',
            ],
        ]);
    }
}

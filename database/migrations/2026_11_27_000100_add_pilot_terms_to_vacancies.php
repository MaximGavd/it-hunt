<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const COLUMNS = [
        'salary_period', 'salary_basis', 'office_days', 'work_from_moldova',
        'team_languages', 'interview_languages', 'hiring_stages',
    ];

    public function up(): void
    {
        Schema::table('vacancies', function (Blueprint $table) {
            // Pilot vacancy terms (spec 028 AC-2, AC-3). Every column is nullable and no backfill
            // runs: NULL means "the employer has not said", so vacancies saved before this slice
            // stay unknown instead of being given a guessed period, tax basis or schedule.
            $table->string('salary_period', 10)->nullable()->after('currency');   // hour|day|month|year
            $table->string('salary_basis', 10)->nullable()->after('salary_period'); // gross|net
            $table->unsignedTinyInteger('office_days')->nullable()->after('work_type'); // per week, 0-7
            $table->boolean('work_from_moldova')->nullable()->after('office_days'); // true|false, NULL unknown
            $table->json('team_languages')->nullable()->after('languages');
            $table->json('interview_languages')->nullable()->after('team_languages');
            $table->json('hiring_stages')->nullable()->after('interview_languages'); // ordered stage names
        });
    }

    public function down(): void
    {
        Schema::table('vacancies', function (Blueprint $table) {
            $table->dropColumn(self::COLUMNS);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('candidate_profiles', function (Blueprint $table) {
            $table->unique('user_id');
            $table->boolean('open_to_offers')->default(false);
            $table->timestamp('discovery_paused_until')->nullable();
            $table->string('salary_currency', 3)->nullable();
            $table->string('salary_period', 10)->nullable();
            $table->string('salary_basis', 10)->nullable();
            $table->json('required_conditions')->nullable();
        });

        Schema::create('candidate_excluded_companies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('candidate_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['candidate_profile_id', 'company_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('candidate_excluded_companies');

        Schema::table('candidate_profiles', function (Blueprint $table) {
            $table->dropUnique(['user_id']);
            $table->dropColumn([
                'open_to_offers', 'discovery_paused_until', 'salary_currency',
                'salary_period', 'salary_basis', 'required_conditions',
            ]);
        });
    }
};

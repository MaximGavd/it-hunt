<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('candidate_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('headline')->nullable();
            $table->text('bio')->nullable();
            $table->string('seniority')->nullable();       // junior|mid|senior|lead
            $table->unsignedSmallInteger('years_experience')->nullable();
            $table->json('skills')->nullable();
            $table->json('technologies')->nullable();
            $table->json('languages')->nullable();
            $table->string('github_url')->nullable();
            $table->string('linkedin_url')->nullable();
            $table->string('portfolio_url')->nullable();
            $table->unsignedInteger('salary_min')->nullable();
            $table->unsignedInteger('salary_max')->nullable();
            $table->string('work_type')->nullable();       // remote|hybrid|office
            $table->json('preferred_locations')->nullable();
            $table->string('preferred_company_size')->nullable();
            $table->string('resume_path')->nullable();
            $table->timestamp('resume_parsed_at')->nullable();
            // embedding vector(N) added by the pgvector migration on Postgres (no-op on SQLite)
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('candidate_profiles');
    }
};

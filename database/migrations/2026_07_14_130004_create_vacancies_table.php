<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vacancies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->string('slug')->unique();
            $table->string('title');
            $table->text('description');
            $table->json('required_skills')->nullable();
            $table->json('technologies')->nullable();
            $table->string('seniority')->nullable();
            $table->json('languages')->nullable();
            $table->unsignedInteger('salary_min')->nullable();
            $table->unsignedInteger('salary_max')->nullable();
            $table->string('currency', 3)->default('MDL');
            $table->string('work_type')->nullable();        // remote|hybrid|office
            $table->string('employment_type')->nullable();  // full|part|contract|intern
            $table->string('location')->nullable();
            $table->string('status')->default('draft');      // draft|published|closed
            $table->timestamp('published_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->string('meta_title')->nullable();
            $table->string('meta_description')->nullable();
            // embedding vector(N) added by the pgvector migration on Postgres (no-op on SQLite)
            $table->timestamps();
            $table->softDeletes();
            $table->index(['status', 'published_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vacancies');
    }
};

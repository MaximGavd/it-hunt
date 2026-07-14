<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vacancy_id')->constrained()->cascadeOnDelete();
            // Nullable: null for guest applications (identity via guest_* fields).
            $table->foreignId('candidate_profile_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('guest_email')->nullable();
            $table->string('guest_name')->nullable();
            $table->string('guest_resume_path')->nullable();
            $table->string('stage')->default('applied'); // applied|screening|interview|offer|hired|rejected
            $table->unsignedTinyInteger('ai_match_score')->nullable(); // 0-100
            $table->string('ai_category')->nullable();   // excellent|strong|good|potential|weak|not_suitable
            $table->json('ai_factors')->nullable();
            $table->timestamp('ai_scored_at')->nullable();
            $table->boolean('is_ai_scored')->default(false);
            $table->text('cover_note')->nullable();
            $table->timestamps();

            // Duplicate-application guards (edge case): one per identity per vacancy.
            $table->unique(['vacancy_id', 'candidate_profile_id']);
            $table->unique(['vacancy_id', 'guest_email']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('applications');
    }
};

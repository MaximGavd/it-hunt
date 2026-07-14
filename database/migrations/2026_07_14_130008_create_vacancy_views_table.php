<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vacancy_views', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vacancy_id')->constrained()->cascadeOnDelete();
            $table->foreignId('viewer_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('session_hash')->nullable();
            $table->timestamp('created_at')->nullable();
            $table->index(['vacancy_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vacancy_views');
    }
};

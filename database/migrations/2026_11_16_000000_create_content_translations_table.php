<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Cache of machine-translated public content (spec 005, data-model.md).
 *
 * A row is valid only while source_hash equals sha256 of the current field
 * value (FR-423); text is null when the provider detected the content is
 * already in the target locale (FR-424).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('content_translations', function (Blueprint $table) {
            $table->id();
            // Morph pair (vacancy|company); also creates the (type, id) index
            // used for batch lookup and the forceDeleted cascade (FR-433).
            $table->morphs('translatable');
            $table->enum('field', ['title', 'description']);
            $table->enum('locale', ['en', 'ro', 'ru']); // target language
            $table->char('source_hash', 64);             // sha256 of the source text
            $table->string('source_locale', 8);          // detected by the provider
            $table->text('text')->nullable();            // null = already in that language
            $table->string('provider');                  // driver name
            $table->timestamps();

            // One cached translation per record/field/language (FR-423).
            $table->unique(
                ['translatable_type', 'translatable_id', 'field', 'locale'],
                'content_translations_record_field_locale_unique',
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('content_translations');
    }
};

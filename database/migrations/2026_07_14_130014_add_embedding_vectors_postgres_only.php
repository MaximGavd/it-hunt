<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Adds pgvector embedding columns + ANN indexes (spec 001 T008).
 *
 * Runs only on PostgreSQL; SQLite (local dev/tests) has no vector support,
 * where the deterministic FallbackMatcher is used instead (FR-046).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! $this->isPostgres()) {
            return; // no-op guard on SQLite/MySQL
        }

        $dimension = (int) config('ai.embedding_dimension', 1536);

        DB::statement('CREATE EXTENSION IF NOT EXISTS vector');

        DB::statement("ALTER TABLE vacancies ADD COLUMN IF NOT EXISTS embedding vector({$dimension})");
        DB::statement("ALTER TABLE candidate_profiles ADD COLUMN IF NOT EXISTS embedding vector({$dimension})");

        DB::statement('CREATE INDEX IF NOT EXISTS vacancies_embedding_idx ON vacancies USING hnsw (embedding vector_cosine_ops)');
        DB::statement('CREATE INDEX IF NOT EXISTS candidate_profiles_embedding_idx ON candidate_profiles USING hnsw (embedding vector_cosine_ops)');
    }

    public function down(): void
    {
        if (! $this->isPostgres()) {
            return;
        }

        DB::statement('DROP INDEX IF EXISTS vacancies_embedding_idx');
        DB::statement('DROP INDEX IF EXISTS candidate_profiles_embedding_idx');
        DB::statement('ALTER TABLE vacancies DROP COLUMN IF EXISTS embedding');
        DB::statement('ALTER TABLE candidate_profiles DROP COLUMN IF EXISTS embedding');
    }

    private function isPostgres(): bool
    {
        return Schema::getConnection()->getDriverName() === 'pgsql';
    }
};

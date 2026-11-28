<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->string('slug')->nullable()->unique()->after('name');
            $table->text('description')->nullable()->after('slug');
            $table->string('size')->nullable()->after('description');       // e.g. 1-10, 11-50, ...
            $table->string('website')->nullable()->after('size');
            $table->string('logo_path')->nullable()->after('website');
            $table->string('verification_status')->default('pending')->after('logo_path'); // pending|verified|rejected
            $table->timestamp('verified_at')->nullable()->after('verification_status');
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->dropSoftDeletes();
            $table->dropColumn([
                'slug', 'description', 'size', 'website', 'logo_path',
                'verification_status', 'verified_at',
            ]);
        });
    }
};

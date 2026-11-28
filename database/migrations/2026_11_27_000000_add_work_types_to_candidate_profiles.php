<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('candidate_profiles', function (Blueprint $table) {
            // A candidate can prefer several work types (spec 025 FR-901). The old single
            // `work_type` column stays, unread and unwritten; dropping it is a later slice.
            $table->json('work_types')->nullable()->after('work_type');
        });

        foreach (['remote', 'hybrid', 'office'] as $workType) {
            DB::table('candidate_profiles')
                ->where('work_type', $workType)
                ->update(['work_types' => json_encode([$workType])]);
        }
    }

    public function down(): void
    {
        Schema::table('candidate_profiles', function (Blueprint $table) {
            $table->dropColumn('work_types');
        });
    }
};

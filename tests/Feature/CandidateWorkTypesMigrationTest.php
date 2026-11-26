<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * Spec 025 SC-903: the migration adds `work_types` and backfills it from the old single
 * `work_type`. The test steps the migration back, stores rows the way they looked before
 * it, then runs it forward again.
 */
class CandidateWorkTypesMigrationTest extends TestCase
{
    use RefreshDatabase;

    private function migration(): Migration
    {
        $files = glob(database_path('migrations/*_add_work_types_to_candidate_profiles.php'));
        $this->assertCount(1, $files);

        return require $files[0];
    }

    private function profileRow(?string $workType): User
    {
        $user = User::factory()->create(['role' => 'candidate']);
        DB::table('candidate_profiles')->insert([
            'user_id' => $user->id,
            'headline' => 'Dev',
            'work_type' => $workType,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    private function workTypesProp(User $user): array
    {
        $prop = null;
        $this->actingAs($user)->get('/profile')
            ->assertInertia(function (Assert $page) use (&$prop) {
                $prop = $page->toArray()['props']['profile']['work_types'];
                $page->has('profile.work_types');
            });

        return $prop;
    }

    public function test_the_migration_adds_a_nullable_work_types_column_and_keeps_the_old_one(): void
    {
        $this->assertTrue(Schema::hasColumn('candidate_profiles', 'work_types'));
        $this->assertTrue(Schema::hasColumn('candidate_profiles', 'work_type'));
    }

    public function test_it_backfills_work_types_from_the_old_single_value(): void
    {
        $migration = $this->migration();
        $migration->down();
        $this->assertFalse(Schema::hasColumn('candidate_profiles', 'work_types'));

        $hybrid = $this->profileRow('hybrid');
        $remote = $this->profileRow('remote');
        $office = $this->profileRow('office');
        $none = $this->profileRow(null);
        $blank = $this->profileRow('');

        $migration->up();

        $this->assertSame(['hybrid'], $this->workTypesProp($hybrid));
        $this->assertSame(['remote'], $this->workTypesProp($remote));
        $this->assertSame(['office'], $this->workTypesProp($office));
        $this->assertSame([], $this->workTypesProp($none));
        $this->assertSame([], $this->workTypesProp($blank));

        $this->assertNull(DB::table('candidate_profiles')->where('user_id', $none->id)->value('work_types'));
        $this->assertNull(DB::table('candidate_profiles')->where('user_id', $blank->id)->value('work_types'));
        $this->assertSame('hybrid', DB::table('candidate_profiles')->where('user_id', $hybrid->id)->value('work_type'));
    }

    public function test_the_migration_is_reversible_and_leaves_the_old_column_intact(): void
    {
        $user = $this->profileRow('remote');

        $migration = $this->migration();
        $migration->down();

        $this->assertFalse(Schema::hasColumn('candidate_profiles', 'work_types'));
        $this->assertSame('remote', DB::table('candidate_profiles')->where('user_id', $user->id)->value('work_type'));

        $migration->up();

        $this->assertSame(['remote'], $this->workTypesProp($user));
    }
}

<?php

namespace App\Console\Commands;

use App\Console\Commands\Concerns\ReadsCatalogueOptions;
use Illuminate\Console\Command;
use InvalidArgumentException;

/**
 * Catalogue completeness gate (spec 005, FR-414, SC-401): fails when any key
 * used in the code, or any English framework group entry, is missing from a
 * target locale. Runs research.md §2 steps 1–2 only; never translates.
 */
class I18nCheck extends Command
{
    use ReadsCatalogueOptions;

    protected $signature = 'i18n:check
        {--locale=ro,ru : Comma-separated locales to compare against English}
        {--path=* : Source directory to scan for t()/__()/@lang()/trans()/trans_choice() keys (default: resources/js, resources/views, app)}
        {--lang= : Catalogue directory (default: lang/)}';

    protected $description = 'Fail when an interface string used in the code is missing from the ro or ru catalogue';

    public function handle(): int
    {
        try {
            $locales = $this->targetLocales();
        } catch (InvalidArgumentException $e) {
            $this->components->error($e->getMessage());

            return self::INVALID;
        }

        $catalogue = $this->catalogue();
        $total = 0;

        foreach ($locales as $locale) {
            $missing = $catalogue->missing($locale);
            $count = count($missing['json']) + array_sum(array_map('count', $missing['groups']));
            $total += $count;

            if ($count === 0) {
                $this->components->info("{$locale}: complete.");

                continue;
            }

            $this->components->error("{$locale}: {$count} missing.");

            foreach ($missing['json'] as $key) {
                $this->line("  {$locale}.json  {$key}");
            }

            foreach ($missing['groups'] as $group => $keys) {
                foreach ($keys as $key) {
                    $this->line("  {$locale}/{$group}.php  {$key}");
                }
            }
        }

        if ($total > 0) {
            $this->newLine();
            $this->line('Run `php artisan i18n:fill` to machine-translate the missing entries, then review the diff.');

            return self::FAILURE;
        }

        return self::SUCCESS;
    }
}

<?php

namespace App\Console\Commands;

use App\Console\Commands\Concerns\ReadsCatalogueOptions;
use App\Services\Translation\Catalogue;
use App\Services\Translation\Glossary;
use App\Services\Translation\MaskedText;
use App\Services\Translation\TextMasker;
use App\Services\Translation\TranslationProvider;
use App\Services\Translation\TranslationUnavailable;
use Illuminate\Console\Command;
use InvalidArgumentException;

/**
 * Development-time machine fill of the interface catalogue (spec 005,
 * research.md §2; FR-411–413, FR-415, SC-402):
 *
 *  1. collect keys used in code and every English framework-group entry;
 *  2. per locale keep every existing entry untouched, take only missing keys;
 *  3. mask HTML markup, placeholders, glossary terms and contacts as ⟦n⟧
 *     tokens, send batches of ≤ 50 strings through the bound
 *     TranslationProvider, restore;
 *  4. reject output whose placeholder or markup multiset differs from the
 *     source (FR-412), that dropped, duplicated, altered or invented a
 *     token (FR-412, FR-415), or is empty — the key stays missing;
 *  5. write sorted, version-controlled files for review in the diff.
 *
 * The runtime never calls a provider for interface strings (FR-413).
 */
class I18nFill extends Command
{
    use ReadsCatalogueOptions;

    public const BATCH_SIZE = 50;

    protected $signature = 'i18n:fill
        {--locale=ro,ru : Comma-separated locales to fill}
        {--dry-run : Translate and print the additions without writing any file}
        {--path=* : Source directory to scan for t()/__()/@lang()/trans()/trans_choice() keys (default: resources/js, resources/views, app)}
        {--lang= : Catalogue directory (default: lang/)}';

    protected $description = 'Machine-translate missing ro/ru catalogue entries through the configured provider (never overwrites)';

    public function handle(TranslationProvider $provider): int
    {
        try {
            $locales = $this->targetLocales();
        } catch (InvalidArgumentException $e) {
            $this->components->error($e->getMessage());

            return self::INVALID;
        }

        $dryRun = (bool) $this->option('dry-run');
        $catalogue = $this->catalogue();
        $masker = TextMasker::forCatalogue(Glossary::fromConfig());

        if ($dryRun) {
            $this->components->warn('Dry run: nothing will be written.');
        }

        foreach ($locales as $locale) {
            $items = $this->missingItems($catalogue, $locale);

            if ($items === []) {
                $this->components->info("{$locale}: nothing missing.");

                continue;
            }

            $accepted = [];
            $rejected = [];
            $unavailable = null;

            foreach (array_chunk($items, self::BATCH_SIZE) as $batch) {
                $masked = array_map(static fn (array $item) => $masker->mask($item['source']), $batch);

                try {
                    $results = $provider->translate(array_map(static fn ($m): string => $m->text, $masked), $locale);
                } catch (TranslationUnavailable $e) {
                    $unavailable = $e->getMessage();

                    break;
                }

                foreach ($batch as $n => $item) {
                    $output = $results[$n]['text'] ?? null;
                    $reason = is_string($output)
                        ? $this->rejectionReason($item['source'], $output, $masked[$n], $masker)
                        : 'no output returned';

                    if ($reason === null) {
                        $accepted[] = $item + ['translation' => $masker->unmask($output, $masked[$n])];
                    } else {
                        $rejected[] = $item + ['reason' => $reason];
                    }
                }
            }

            if (! $dryRun) {
                $this->write($catalogue, $locale, $accepted);
            }

            $this->report($locale, $accepted, $rejected, count($items), $dryRun);

            if ($unavailable !== null) {
                $this->components->error("Translation provider unavailable: {$unavailable}");

                return self::FAILURE;
            }
        }

        return self::SUCCESS;
    }

    /**
     * @return list<array{type: 'json'|'group', group: string|null, key: string, label: string, source: string}>
     */
    private function missingItems(Catalogue $catalogue, string $locale): array
    {
        $missing = $catalogue->missing($locale);
        $items = [];

        foreach ($missing['json'] as $key) {
            $items[] = ['type' => 'json', 'group' => null, 'key' => $key, 'label' => $key, 'source' => $catalogue->jsonSource($key)];
        }

        foreach ($missing['groups'] as $group => $keys) {
            foreach ($keys as $key) {
                $items[] = [
                    'type' => 'group',
                    'group' => $group,
                    'key' => $key,
                    'label' => "{$group}.{$key}",
                    'source' => $catalogue->groupSource($group, $key),
                ];
            }
        }

        return $items;
    }

    /**
     * Why a provider output must not be stored, or null when it may be. The
     * placeholder and markup multisets are compared on the restored text; the
     * token integrity check runs on the raw output, because a dropped,
     * duplicated or replaced token (glossary term, contact, placeholder or
     * markup) cannot be detected after restoring. It also rejects any unknown
     * ⟦n⟧ token the provider invented.
     */
    private function rejectionReason(string $source, string $output, MaskedText $masked, TextMasker $masker): ?string
    {
        $translation = $masker->unmask($output, $masked);

        if (trim($translation) === '') {
            return 'empty translation';
        }

        if (TextMasker::placeholders($translation) !== TextMasker::placeholders($source)) {
            return 'placeholders differ from the English source';
        }

        if (TextMasker::markup($translation) !== TextMasker::markup($source)) {
            return 'markup tags or entities differ from the English source';
        }

        if (! $masked->tokensIntact($output)) {
            return 'protected terms or tokens were dropped, duplicated or altered';
        }

        return null;
    }

    /**
     * @param  list<array{type: string, group: string|null, key: string, translation: string}>  $accepted
     */
    private function write(Catalogue $catalogue, string $locale, array $accepted): void
    {
        $json = [];
        $groups = [];

        foreach ($accepted as $item) {
            if ($item['type'] === 'json') {
                $json[$item['key']] = $item['translation'];
            } else {
                $groups[$item['group']][$item['key']] = $item['translation'];
            }
        }

        if ($json !== []) {
            $catalogue->addJson($locale, $json);
        }

        foreach ($groups as $group => $additions) {
            $catalogue->addGroup($locale, $group, $additions);
        }
    }

    /**
     * @param  list<array<string, mixed>>  $accepted
     * @param  list<array<string, mixed>>  $rejected
     */
    private function report(string $locale, array $accepted, array $rejected, int $missing, bool $dryRun): void
    {
        if ($this->output->isVerbose() || $dryRun) {
            foreach ($accepted as $item) {
                $this->line("  + {$locale}  {$item['label']}  →  {$item['translation']}");
            }
        }

        foreach ($rejected as $item) {
            $this->line("  ✗ {$locale}  {$item['label']}  ({$item['reason']})");
        }

        $verb = $dryRun ? 'would add' : 'added';
        $left = $missing - count($accepted);

        $this->components->info(sprintf(
            '%s: %d %s, %d rejected, %d still missing (fall back to English).',
            $locale,
            count($accepted),
            $verb,
            count($rejected),
            $left,
        ));
    }
}

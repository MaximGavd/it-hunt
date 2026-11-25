<?php

namespace App\Services\Translation;

use Illuminate\Support\Arr;
use Illuminate\Support\Facades\File;
use Symfony\Component\Finder\SplFileInfo;

/**
 * The interface-string catalogue on disk (spec 005, research.md §1–§2), shared
 * by the i18n:check and i18n:fill commands.
 *
 *  - `lang/{locale}.json` — keyed by English source text; `en.json` only holds
 *    entries whose English display differs from the key.
 *  - `lang/{locale}/{group}.php` — Laravel's framework groups (auth, passwords,
 *    validation, pagination); nested arrays, addressed with dot notation.
 *
 * Keys in use are the string literals passed to `t()`, `__()`, `@lang()`,
 * `trans()` and `trans_choice()` in the scanned source directories; a literal naming an English group entry
 * (e.g. `auth.failed`) counts as a group key, anything else as a JSON key.
 */
final class Catalogue
{
    private const SOURCE_EXTENSIONS = ['php', 'ts', 'tsx', 'js', 'jsx'];

    // A t, __, @lang, trans or trans_choice call whose first argument is a
    // single-, double- or back-quoted literal; a variable or concatenation is
    // not an interface key.
    private const CALL = '/(?<![\w$])(t|__|@lang|trans|trans_choice)\(\s*(?:\'((?:[^\'\\\\]|\\\\.)*)\'|"((?:[^"\\\\]|\\\\.)*)"|`((?:[^`\\\\$]|\\\\.)*)`)\s*[,)]/s';

    /** @var array<string, array<string, mixed>> */
    private array $groupCache = [];

    /**
     * @param  list<string>  $sourcePaths
     */
    public function __construct(
        private readonly string $langPath,
        private readonly array $sourcePaths,
    ) {}

    /**
     * @return list<string>
     */
    public static function defaultSourcePaths(): array
    {
        return [resource_path('js'), resource_path('views'), app_path()];
    }

    /**
     * Every distinct literal key used in the source, in first-seen order.
     *
     * @return list<string>
     */
    public function usedKeys(): array
    {
        $keys = [];

        foreach ($this->sourceFiles() as $file) {
            $isPhp = str_ends_with($file->getFilename(), '.php');

            preg_match_all(self::CALL, $file->getContents(), $matches, PREG_SET_ORDER | PREG_UNMATCHED_AS_NULL);

            foreach ($matches as $match) {
                $key = $this->unescape($match, $isPhp);
                if ($key !== '' && ! isset($keys[$key])) {
                    $keys[$key] = true;
                }
            }
        }

        return array_map('strval', array_keys($keys));
    }

    /**
     * Keys used in the source that live in the JSON catalogue.
     *
     * @return list<string>
     */
    public function usedJsonKeys(): array
    {
        return array_values(array_filter($this->usedKeys(), fn (string $key): bool => ! $this->isGroupKey($key)));
    }

    /**
     * Keys absent from a locale: JSON keys used in code, and every English
     * group entry (which also covers group keys used in code).
     *
     * @return array{json: list<string>, groups: array<string, list<string>>}
     */
    public function missing(string $locale): array
    {
        $present = $this->json($locale);
        $json = array_values(array_filter(
            $this->usedJsonKeys(),
            static fn (string $key): bool => ! array_key_exists($key, $present),
        ));

        $groups = [];
        foreach ($this->englishGroupNames() as $group) {
            $have = $this->flatStrings($this->group($locale, $group));
            $absent = array_values(array_diff(
                array_keys($this->flatStrings($this->group('en', $group))),
                array_keys($have),
            ));

            if ($absent !== []) {
                $groups[$group] = array_map('strval', $absent);
            }
        }

        return ['json' => $json, 'groups' => $groups];
    }

    /**
     * English text to translate for a JSON key: the en.json override, else the key.
     */
    public function jsonSource(string $key): string
    {
        $override = $this->json('en')[$key] ?? null;

        return is_string($override) && $override !== '' ? $override : $key;
    }

    public function groupSource(string $group, string $key): string
    {
        return (string) ($this->flatStrings($this->group('en', $group))[$key] ?? '');
    }

    /**
     * @return array<string, mixed>
     */
    public function json(string $locale): array
    {
        $path = $this->jsonPath($locale);
        if (! File::exists($path)) {
            return [];
        }

        $decoded = json_decode(File::get($path), true, flags: JSON_THROW_ON_ERROR);

        return is_array($decoded) ? $decoded : [];
    }

    /**
     * @return list<string>
     */
    public function englishGroupNames(): array
    {
        $directory = $this->langPath.'/en';
        if (! File::isDirectory($directory)) {
            return [];
        }

        $names = array_map(
            static fn (SplFileInfo $file): string => $file->getFilenameWithoutExtension(),
            File::files($directory),
        );
        sort($names, SORT_STRING);

        return $names;
    }

    /**
     * @return array<string, mixed>
     */
    public function group(string $locale, string $group): array
    {
        $path = $this->groupPath($locale, $group);

        if (! array_key_exists($path, $this->groupCache)) {
            $lines = File::exists($path) ? File::getRequire($path) : [];
            $this->groupCache[$path] = is_array($lines) ? $lines : [];
        }

        return $this->groupCache[$path];
    }

    /**
     * Add entries to a locale's JSON catalogue, never replacing an existing
     * one (FR-411), and write it with keys sorted alphabetically (research §2).
     *
     * @param  array<string, string>  $additions
     */
    public function addJson(string $locale, array $additions): void
    {
        $entries = $this->json($locale) + $additions;
        uksort($entries, self::compareKeys(...));

        $json = $entries === []
            ? '{}'
            : json_encode($entries, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);

        File::put($this->jsonPath($locale), $json."\n");
    }

    /**
     * Add dot-notation entries to a locale's PHP group, keeping existing
     * values and nesting, and write it sorted.
     *
     * @param  array<string, string>  $additions
     */
    public function addGroup(string $locale, string $group, array $additions): void
    {
        $lines = $this->group($locale, $group);
        foreach ($additions as $key => $value) {
            if (! Arr::has($lines, (string) $key)) {
                Arr::set($lines, (string) $key, $value);
            }
        }

        $lines = self::sortRecursive($lines);

        File::ensureDirectoryExists($this->langPath.'/'.$locale);
        File::put($this->groupPath($locale, $group), "<?php\n\nreturn ".self::export($lines).";\n");

        unset($this->groupCache[$this->groupPath($locale, $group)]);
    }

    private function isGroupKey(string $key): bool
    {
        if (! str_contains($key, '.')) {
            return false;
        }

        [$group, $item] = explode('.', $key, 2);

        return in_array($group, $this->englishGroupNames(), true)
            && is_string(Arr::get($this->group('en', $group), $item));
    }

    /**
     * Only string leaves count as entries (e.g. `validation.attributes` = []).
     *
     * @param  array<string, mixed>  $lines
     * @return array<string, string>
     */
    private function flatStrings(array $lines): array
    {
        return array_filter(Arr::dot($lines), 'is_string');
    }

    /**
     * @return iterable<SplFileInfo>
     */
    private function sourceFiles(): iterable
    {
        foreach ($this->sourcePaths as $path) {
            if (! File::isDirectory($path)) {
                continue;
            }

            foreach (File::allFiles($path) as $file) {
                $name = $file->getFilename();

                if (in_array($file->getExtension(), self::SOURCE_EXTENSIONS, true)
                    && ! preg_match('/\.test\.[jt]sx?$/', $name)) {
                    yield $file;
                }
            }
        }
    }

    /**
     * @param  array<int, string|null>  $match
     */
    private function unescape(array $match, bool $isPhp): string
    {
        if ($match[2] !== null) {
            // PHP single quotes only escape \' and \\; JS quotes are C-like.
            return $isPhp ? strtr($match[2], ['\\\\' => '\\', "\\'" => "'"]) : stripcslashes($match[2]);
        }

        return stripcslashes($match[3] ?? $match[4] ?? '');
    }

    private function jsonPath(string $locale): string
    {
        return $this->langPath.'/'.$locale.'.json';
    }

    private function groupPath(string $locale, string $group): string
    {
        return $this->langPath.'/'.$locale.'/'.$group.'.php';
    }

    private static function compareKeys(int|string $a, int|string $b): int
    {
        return strcasecmp((string) $a, (string) $b) ?: strcmp((string) $a, (string) $b);
    }

    /**
     * @param  array<int|string, mixed>  $lines
     * @return array<int|string, mixed>
     */
    private static function sortRecursive(array $lines): array
    {
        uksort($lines, self::compareKeys(...));

        foreach ($lines as $key => $value) {
            if (is_array($value)) {
                $lines[$key] = self::sortRecursive($value);
            }
        }

        return $lines;
    }

    /**
     * @param  array<int|string, mixed>  $lines
     */
    private static function export(array $lines, int $depth = 1): string
    {
        if ($lines === []) {
            return '[]';
        }

        $indent = str_repeat('    ', $depth);
        $body = '';
        foreach ($lines as $key => $value) {
            $exported = is_array($value) ? self::export($value, $depth + 1) : var_export($value, true);
            $body .= $indent.var_export($key, true).' => '.$exported.",\n";
        }

        return "[\n".$body.str_repeat('    ', $depth - 1).']';
    }
}

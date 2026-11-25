<?php

namespace App\Console\Commands\Concerns;

use App\Http\Controllers\SettingsController;
use App\Services\Translation\Catalogue;
use InvalidArgumentException;

/**
 * Shared `--locale`, `--path` and `--lang` options of the i18n commands. The
 * path options default to the real repository and exist so tests can point
 * the commands at fixture directories.
 */
trait ReadsCatalogueOptions
{
    protected function catalogue(): Catalogue
    {
        $paths = array_values(array_filter((array) $this->option('path')));
        $lang = $this->option('lang');

        return new Catalogue(
            is_string($lang) && $lang !== '' ? rtrim($lang, '/') : lang_path(),
            $paths !== [] ? $paths : Catalogue::defaultSourcePaths(),
        );
    }

    /**
     * Target locales: every supported language except the English source.
     *
     * @return list<string>
     */
    protected function targetLocales(): array
    {
        $allowed = array_values(array_diff(SettingsController::LANGUAGES, ['en']));
        $locales = array_values(array_unique(array_filter(array_map(
            'trim',
            explode(',', (string) $this->option('locale')),
        ))));

        $unknown = array_diff($locales, $allowed);
        if ($locales === [] || $unknown !== []) {
            throw new InvalidArgumentException(
                'Unsupported --locale '.implode(',', $unknown ?: ['(empty)']).'; use any of: '.implode(',', $allowed).'.',
            );
        }

        return $locales;
    }
}

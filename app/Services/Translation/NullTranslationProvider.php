<?php

namespace App\Services\Translation;

/**
 * Default driver: machine translation is off, so every call reports
 * unavailable and callers keep the original text (NFR-403), mirroring how
 * AiMatchingService defaults to FallbackMatcher.
 */
class NullTranslationProvider implements TranslationProvider
{
    public function translate(array $texts, string $targetLocale): array
    {
        throw new TranslationUnavailable('Machine translation is disabled (TRANSLATION_DRIVER=null).');
    }
}

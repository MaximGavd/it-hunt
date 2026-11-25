<?php

namespace App\Services\Translation;

/**
 * Machine-translation boundary (spec 005, research.md §6).
 *
 * Bound in AppServiceProvider from config('translation.driver'), defaulting to
 * NullTranslationProvider. At runtime only ContentTranslator may call it; the
 * i18n:fill command reuses the same binding at development time (FR-413).
 *
 * Implementations receive only the texts to translate — never user ids,
 * cookies or IP addresses (NFR-402). Callers mask contacts, glossary terms
 * and placeholders with TextMasker before calling (FR-415, FR-431).
 */
interface TranslationProvider
{
    /**
     * Translate each text into the target locale, preserving order.
     *
     * Returns exactly one entry per input text, at the same index, with the
     * provider-detected source language. A text already written in the target
     * language comes back unchanged with source_locale equal to the target.
     *
     * @param  list<string>  $texts
     * @param  string  $targetLocale  en|ro|ru
     * @return list<array{text: string, source_locale: string}>
     *
     * @throws TranslationUnavailable when the provider is disabled, fails,
     *                                times out or returns an unusable answer
     *                                (NFR-403: callers fall back to the original).
     */
    public function translate(array $texts, string $targetLocale): array;
}

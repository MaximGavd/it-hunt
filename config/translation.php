<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Machine translation layer (spec 005, research.md §6)
    |--------------------------------------------------------------------------
    |
    | Machine translation is an optional enhancement (NFR-403): no page,
    | browse, search or apply flow may fail or block because of it. The
    | TranslationProvider is resolved from this file and defaults to the
    | NullTranslationProvider, which always reports "unavailable"; callers
    | then render the original text with a "Translation unavailable" note
    | (FR-425), mirroring the AiMatchingService -> FallbackMatcher fallback
    | in config/ai.php.
    |
    */

    // Provider driver behind the TranslationProvider interface. "null" keeps
    // translation off. `?:` also maps an env value of `null` (which env()
    // turns into PHP null) and an empty value back to the "null" driver.
    'driver' => env('TRANSLATION_DRIVER') ?: 'null', // null|anthropic|...

    // Model identifier passed to the real driver; unused by the null driver.
    // `?:` maps the empty TRANSLATION_MODEL= of .env.example to the default.
    'model' => env('TRANSLATION_MODEL') ?: 'claude-opus-5-5',

    // Credentials for the "anthropic" driver (AnthropicTranslationProvider).
    // Empty means the driver reports unavailable. Enable a real driver only
    // after the provider is listed as a processor in the privacy docs and the
    // entry is reviewed: docs/privacy-processors.md (NFR-402).
    'api_key' => env('ANTHROPIC_API_KEY'),

    // Provider call timeout in seconds; a timeout counts as unavailable (FR-425).
    'timeout' => (int) env('TRANSLATION_TIMEOUT', 8),

    // Texts longer than this many characters are not sent (FR-425).
    'max_chars' => (int) env('TRANSLATION_MAX_CHARS', 20000),

    // Page-view-triggered provider calls allowed per client per minute (FR-432).
    'per_client_per_minute' => (int) env('TRANSLATION_PER_CLIENT_PER_MINUTE', 30),

    // Global cap on characters sent to the provider per day (FR-432).
    'daily_char_budget' => (int) env('TRANSLATION_DAILY_CHAR_BUDGET', 200000),

    /*
    |--------------------------------------------------------------------------
    | Glossary of never-translated terms (FR-415)
    |--------------------------------------------------------------------------
    |
    | Applied alike by the i18n:fill command and by content translation:
    | these terms are masked before the provider call and restored verbatim.
    |
    */

    'glossary' => [
        'IT-Hunt',
        'React',
        'Laravel',
        'PHP',
        'TypeScript',
        'JavaScript',
        'Node.js',
        '.NET',
        'Kubernetes',
        'Docker',
        'Python',
        'Java',
        // "Golang", not "Go": the bare word would also freeze the English verb
        // ("Go back") inside ro/ru translations.
        'Golang',
        'AWS',
    ],

];

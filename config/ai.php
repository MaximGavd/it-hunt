<?php

return [

    /*
    |--------------------------------------------------------------------------
    | AI matching layer (spec 001, plan.md)
    |--------------------------------------------------------------------------
    |
    | When disabled (or when no provider credentials are configured), the
    | platform degrades to the deterministic FallbackMatcher and results are
    | labeled non-AI (FR-046). AI must never be a single point of failure
    | for core browsing/applying (constitution, Principle I).
    |
    */

    'enabled' => env('AI_ENABLED', false),

    // Provider is resolved behind the AiMatchingService interface.
    'provider' => env('AI_PROVIDER', 'fallback'), // fallback|openai|anthropic|ollama|...

    'embedding_model' => env('AI_EMBEDDING_MODEL'),

    // Vector dimension for pgvector columns; MUST match the embedding model.
    // Changing the model requires a re-embed migration (spec 002 data-model).
    'embedding_dimension' => (int) env('AI_EMBEDDING_DIMENSION', 1536),

    // Confidence threshold for the "For You" badge (spec 002 FR-101).
    'for_you_confidence' => (float) env('AI_FOR_YOU_CONFIDENCE', 0.75),

];

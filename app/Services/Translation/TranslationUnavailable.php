<?php

namespace App\Services\Translation;

use RuntimeException;

/**
 * The single signal that machine translation could not be produced: null
 * driver, missing credentials, provider error, timeout, refusal or malformed
 * output (FR-425, NFR-403). Callers catch it and keep the original text.
 */
class TranslationUnavailable extends RuntimeException {}

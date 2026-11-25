<?php

namespace App\Services\Translation;

use App\Http\Controllers\SettingsController;
use App\Models\ContentTranslation;
use Illuminate\Cache\RateLimiter;
use Illuminate\Contracts\Cache\Repository as CacheRepository;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Support\Header;
use Throwable;

/**
 * Machine translation of public vacancy/company prose for page views
 * (spec 005, research.md §4–§6). The single owner of cache lookup, staleness
 * check, size/rate/budget limits, masking and fallback; nothing else calls a
 * TranslationProvider at runtime.
 *
 * lookup() reads the cache only and never calls the provider, so a page can
 * render hits at first paint (FR-422). translateMissing() runs in the Inertia
 * deferred follow-up request: it enforces, in order, the allow-list (a
 * TranslatableField cannot be built for anything else), the size limit, the
 * per-client limiter, the global daily budget and masking, then stores what
 * the provider returned. Every failure ends as an `unavailable` item with the
 * original text kept (FR-425, NFR-403) and nothing is ever stored for it.
 *
 * Dormant mode: while no real provider is bound (NullTranslationProvider, the
 * shipped default) the feature is off. Pages show the originals quietly and
 * defer nothing; only already-valid cached rows are still served as hits.
 * `unavailable` is therefore reserved for a configured provider that failed,
 * timed out, hit a limit or returned an unusable answer.
 *
 * Fail-safe boundary: the cache, limiter, budget and database are optional
 * plumbing for an optional enhancement (NFR-403). Any Throwable from them (a
 * locked SQLite cache table, an unreachable Redis, a failed insert) is logged
 * at warning level, class name only, and ends as `unavailable` for the fields
 * concerned; the one exception is a failed insert after a successful provider
 * call, which still returns the translated text, uncached (see store()).
 *
 * Items: `{status: translated|same_language|unavailable, text, source_locale}`.
 */
class ContentTranslator
{
    public const TRANSLATED = 'translated';

    public const SAME_LANGUAGE = 'same_language';

    public const UNAVAILABLE = 'unavailable';

    public function __construct(
        private readonly TranslationProvider $provider,
        private readonly RateLimiter $limiter,
        private readonly CacheRepository $cache,
        private readonly Glossary $glossary,
    ) {}

    /**
     * True when no real translation provider is configured. Callers skip the
     * deferred follow-up entirely (nothing is pending, nothing to announce);
     * the single source of truth for that decision.
     */
    public function isDormant(): bool
    {
        return $this->provider instanceof NullTranslationProvider;
    }

    /**
     * Valid cached results for the fields, keyed by TranslatableField::key().
     * A field with no valid row (none, or the source text changed since it was
     * translated) maps to null; blank fields are left out. Never calls the
     * provider (FR-422, FR-423).
     *
     * A failing cache read degrades to "nothing cached" so the page still
     * renders its originals (NFR-403).
     *
     * @param  list<TranslatableField>  $fields
     * @return array<string, array{status: string, text: string|null, source_locale: string|null}|null>
     */
    public function lookup(array $fields, string $locale): array
    {
        try {
            return $this->readCache($fields, $locale);
        } catch (Throwable $e) {
            $this->logFailure('Content translation lookup failed', $e);

            $result = [];
            foreach ($fields as $field) {
                if (! $field->isBlank()) {
                    $result[$field->key()] = null;
                }
            }

            return $result;
        }
    }

    /**
     * The deferred `contentTranslations` prop for a page, or nothing.
     *
     * Announced while a provider is configured and at least one field has no
     * valid cache entry. The follow-up request re-runs the controller, where
     * those fields may have been cached by another request in the meantime;
     * so a partial reload that asks for the prop always gets it, and then
     * carries every field of the page (hits included) so the client can
     * resolve all of them (FR-422, SC-403).
     *
     * @param  list<TranslatableField>  $fields
     * @param  array<string, mixed>  $hits  result of lookup() for the same fields
     * @return array<string, mixed>
     */
    public function deferredProp(Request $request, array $fields, array $hits, string $locale, string $client): array
    {
        if ($this->isDormant()) {
            return [];
        }

        $misses = array_values(array_filter(
            $fields,
            fn (TranslatableField $f) => array_key_exists($f->key(), $hits) && $hits[$f->key()] === null,
        ));
        $requested = in_array('contentTranslations', explode(',', (string) $request->header(Header::PARTIAL_ONLY, '')), true);

        if ($misses === [] && ! $requested) {
            return [];
        }

        $payloadFields = $requested ? $fields : $misses;

        return ['contentTranslations' => Inertia::defer(fn () => $this->translateMissing($payloadFields, $locale, $client))];
    }

    /**
     * @param  list<TranslatableField>  $fields
     * @return array<string, array{status: string, text: string|null, source_locale: string|null}|null>
     */
    private function readCache(array $fields, string $locale): array
    {
        $result = [];
        $byType = [];

        foreach ($fields as $field) {
            if ($field->isBlank()) {
                continue;
            }

            $result[$field->key()] = null;
            $byType[$field->type][] = $field;
        }

        foreach ($byType as $type => $group) {
            $rows = ContentTranslation::query()
                ->where('translatable_type', $type)
                ->whereIn('translatable_id', array_values(array_unique(array_map(fn (TranslatableField $f) => $f->id, $group))))
                ->whereIn('field', array_values(array_unique(array_map(fn (TranslatableField $f) => $f->field, $group))))
                ->where('locale', $locale)
                ->get()
                ->keyBy(fn (ContentTranslation $row) => "{$type}:{$row->translatable_id}:{$row->field}");

            foreach ($group as $field) {
                $row = $rows->get($field->key());

                // Valid only while the stored hash is the current text's hash.
                if ($row !== null && hash_equals((string) $row->source_hash, $field->hash())) {
                    $result[$field->key()] = $this->hit($row, $locale);
                }
            }
        }

        return $result;
    }

    /**
     * Translate and store every field that has no valid cached result, for the
     * deferred `contentTranslations` prop. Returns the whole payload, hits
     * included, so the client needs one source of truth.
     *
     * @param  list<TranslatableField>  $fields
     * @param  string  $client  per-client limiter identity (session id); local only, never sent to the provider
     * @return array{locale: string, items: array<string, array{status: string, text: string|null, source_locale: string|null}>}
     */
    public function translateMissing(array $fields, string $locale, string $client): array
    {
        try {
            return $this->resolve($fields, $locale, $client);
        } catch (Throwable $e) {
            // Cache read, limiter, budget or anything else around the provider (FR-425, NFR-403, SC-405).
            $this->logFailure('Content translation failed', $e);

            $items = [];
            foreach ($fields as $field) {
                if (! $field->isBlank()) {
                    $items[$field->key()] = self::unavailable();
                }
            }

            return ['locale' => $locale, 'items' => $items];
        }
    }

    /**
     * @param  list<TranslatableField>  $fields
     * @return array{locale: string, items: array<string, array{status: string, text: string|null, source_locale: string|null}>}
     */
    private function resolve(array $fields, string $locale, string $client): array
    {
        $items = [];
        $todo = [];

        foreach ($this->readCache($fields, $locale) as $key => $hit) {
            if ($hit !== null) {
                $items[$key] = $hit;
            }
        }

        foreach ($fields as $field) {
            if (! $field->isBlank() && ! isset($items[$field->key()])) {
                $todo[$field->key()] = $field;
            }
        }

        // Dormant (no provider configured): resolve at once, without touching
        // the limiter, the budget or the provider. Pages never defer in this
        // state, so this only keeps direct calls well-defined.
        $enabled = ! $this->isDormant()
            && in_array($locale, SettingsController::LANGUAGES, true);

        $batch = [];
        $masked = [];
        $masker = new TextMasker($this->glossary);

        foreach ($todo as $key => $field) {
            if (! $enabled || ! $this->withinLimits($field, $client)) {
                $items[$key] = self::unavailable();

                continue;
            }

            $masked[$key] = $masker->mask($field->text);
            $batch[$key] = $field;
        }

        if ($batch !== []) {
            $items += $this->translateBatch($batch, $masked, $masker, $locale);
        }

        // Keep the caller's field order.
        $ordered = [];
        foreach ($fields as $field) {
            if (isset($items[$field->key()])) {
                $ordered[$field->key()] = $items[$field->key()];
            }
        }

        return ['locale' => $locale, 'items' => $ordered];
    }

    /**
     * @return array{status: string, text: null, source_locale: null}
     */
    public static function unavailable(): array
    {
        return ['status' => self::UNAVAILABLE, 'text' => null, 'source_locale' => null];
    }

    /**
     * Size limit, per-client limiter, then the global daily budget, in this
     * order (research.md §6). A field that passes consumes one limiter hit and
     * its length of the budget.
     */
    private function withinLimits(TranslatableField $field, string $client): bool
    {
        try {
            return $this->checkLimits($field, $client);
        } catch (Throwable $e) {
            // A cache or limiter store fault (e.g. a locked SQLite cache table) must not fail the follow-up (SC-405).
            $this->logFailure('Content translation limit check failed', $e);

            return false;
        }
    }

    private function checkLimits(TranslatableField $field, string $client): bool
    {
        $length = mb_strlen($field->text);

        if ($length > (int) config('translation.max_chars')) {
            return false;
        }

        $limiterKey = 'content-translation:'.sha1($client);
        if ($this->limiter->tooManyAttempts($limiterKey, (int) config('translation.per_client_per_minute'))) {
            return false;
        }

        $budgetKey = 'content-translation:budget:'.now()->format('Y-m-d');
        $this->cache->add($budgetKey, 0, now()->addDays(2));
        $used = (int) $this->cache->increment($budgetKey, $length);
        if ($used > (int) config('translation.daily_char_budget')) {
            $this->cache->decrement($budgetKey, $length);

            return false;
        }

        $this->limiter->hit($limiterKey, 60);

        return true;
    }

    /**
     * One provider call for the batch; any failure makes every field of it
     * unavailable, an unusable answer for one field makes only that field so.
     *
     * @param  array<string, TranslatableField>  $batch
     * @param  array<string, MaskedText>  $masked
     * @return array<string, array{status: string, text: string|null, source_locale: string|null}>
     */
    private function translateBatch(array $batch, array $masked, TextMasker $masker, string $locale): array
    {
        $keys = array_keys($batch);

        try {
            $answers = $this->provider->translate(
                array_map(fn (string $key) => $masked[$key]->text, $keys),
                $locale,
            );
        } catch (TranslationUnavailable) {
            return array_fill_keys($keys, self::unavailable());
        } catch (Throwable $e) {
            // A misbehaving driver must not fail the page request (NFR-403).
            $this->logFailure('Content translation provider failed', $e);

            return array_fill_keys($keys, self::unavailable());
        }

        $answers = array_values($answers);
        if (count($answers) !== count($keys)) {
            return array_fill_keys($keys, self::unavailable());
        }

        $items = [];
        foreach ($keys as $index => $key) {
            $items[$key] = $this->accept($batch[$key], $masked[$key], $masker, $answers[$index], $locale);
        }

        return $items;
    }

    /**
     * Validate one provider answer and store it. Tokens are checked on the raw
     * output before anything is restored; a failed check is unavailable, never
     * a partial translation (FR-426, FR-431).
     *
     * @return array{status: string, text: string|null, source_locale: string|null}
     */
    private function accept(TranslatableField $field, MaskedText $masked, TextMasker $masker, mixed $answer, string $locale): array
    {
        $output = is_array($answer) ? ($answer['text'] ?? null) : null;
        $source = is_array($answer) && is_string($answer['source_locale'] ?? null)
            ? mb_substr(strtolower(trim($answer['source_locale'])), 0, 8)
            : '';

        if (! is_string($output) || $source === '') {
            return self::unavailable();
        }

        // Already in the target language: remember that, store no text (FR-424).
        if ($source === $locale) {
            $this->store($field, $locale, $source, null);

            return ['status' => self::SAME_LANGUAGE, 'text' => null, 'source_locale' => $source];
        }

        if (trim($output) === '' || ! $masked->tokensIntact($output)) {
            return self::unavailable();
        }

        $text = $masker->unmask($output, $masked);

        if (TextMasker::containsTokens($text) && ! TextMasker::containsTokens($field->text)) {
            return self::unavailable();
        }

        $this->store($field, $locale, $source, $text);

        return ['status' => self::TRANSLATED, 'text' => $text, 'source_locale' => $source];
    }

    /**
     * Upsert the row for this record/field/language with the hash of the text
     * that was translated, overwriting a stale row in place (FR-423).
     *
     * A failed write is logged and swallowed: the provider call already
     * succeeded, so the caller still returns the translated text for this
     * view (uncached; the next view translates again). The page never fails.
     */
    private function store(TranslatableField $field, string $locale, string $sourceLocale, ?string $text): void
    {
        $key = [
            'translatable_type' => $field->type,
            'translatable_id' => $field->id,
            'field' => $field->field,
            'locale' => $locale,
        ];
        $values = [
            'source_hash' => $field->hash(),
            'source_locale' => $sourceLocale,
            'text' => $text,
            'provider' => (string) config('translation.driver'),
        ];

        try {
            try {
                ContentTranslation::query()->updateOrCreate($key, $values);
            } catch (UniqueConstraintViolationException) {
                // A concurrent request stored the same translation first.
                ContentTranslation::query()->where($key)->update($values);
            }
        } catch (Throwable $e) {
            $this->logFailure('Content translation could not be stored', $e);
        }
    }

    /** Warning with the exception class only: messages and bindings can carry vacancy text. */
    private function logFailure(string $message, Throwable $e): void
    {
        Log::warning($message, ['exception' => $e::class]);
    }

    /**
     * @return array{status: string, text: string|null, source_locale: string|null}|null
     */
    private function hit(ContentTranslation $row, string $locale): ?array
    {
        if ($row->text !== null) {
            return ['status' => self::TRANSLATED, 'text' => $row->text, 'source_locale' => $row->source_locale];
        }

        return $row->source_locale === $locale
            ? ['status' => self::SAME_LANGUAGE, 'text' => null, 'source_locale' => $row->source_locale]
            : null;
    }
}

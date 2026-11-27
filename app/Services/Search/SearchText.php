<?php

namespace App\Services\Search;

/**
 * Deterministic, token-aware text normalization for public job search
 * (spec 028 T001, AC-1).
 *
 * Both the query and the vacancy text go through the same steps, so equivalent
 * spellings ("frontend", "front-end", "front end") reduce to the same token.
 * Exact token matches rank above related matches. Guarded prefixes and tokens
 * that differ only by a `js` / `.js` suffix or plural `s` are related, never exact.
 */
final class SearchText
{
    /** Query/text kept as one token when written with a hyphen, spaces or underscore. */
    private const COMPOUND = '/\bfront[\s\p{Pd}_]*end\b/u';

    /** SQL LIKE pattern per canonical compound token; a superset of every spelling. */
    private const COMPOUND_LIKE = ['frontend' => '%front%end%'];

    /** Lowercase and fold the equivalent spellings onto their canonical token. */
    public static function normalize(string $text): string
    {
        return (string) preg_replace(self::COMPOUND, 'frontend', mb_strtolower($text));
    }

    /**
     * Whole tokens of the text; `+ # .` stay inside a token (c++, c#, node.js).
     *
     * @return list<string>
     */
    public static function tokens(string $text): array
    {
        $parts = preg_split('/[^\p{L}\p{N}+#.]+/u', self::normalize($text)) ?: [];

        return array_values(array_filter(array_map(fn (string $part) => trim($part, '.'), $parts), fn (string $t) => $t !== ''));
    }

    /**
     * Search terms of a query: distinct tokens of at least two characters.
     *
     * @return list<string>
     */
    public static function terms(?string $query): array
    {
        if ($query === null) {
            return [];
        }

        return array_values(array_unique(array_filter(self::tokens($query), fn (string $t) => mb_strlen($t) >= 2)));
    }

    /** SQL prefilter for a term. It only has to be a superset; matching is decided on tokens afterwards. */
    public static function likePattern(string $term): string
    {
        return self::COMPOUND_LIKE[$term] ?? '%'.$term.'%'; // tokens never hold % _ or \
    }

    /** 2 = a whole token equals the term, 1 = a guarded related form, 0 = no hit. */
    public static function match(array $tokens, string $term): int
    {
        if (in_array($term, $tokens, true)) {
            return 2;
        }

        $base = self::base($term);
        foreach ($tokens as $token) {
            if (self::base($token) === $base || self::isGuardedPrefix($term, $token)) {
                return 1;
            }
        }

        return 0;
    }

    /** Permit useful word-start searches while avoiding short and Java/JavaScript collisions. */
    private static function isGuardedPrefix(string $term, string $token): bool
    {
        if (mb_strlen($term) < 4 || $term === 'java' && $token === 'javascript') {
            return false;
        }

        return str_starts_with($token, $term);
    }

    /** Strip a `js` / `.js` suffix and a plural `s`: react, reactjs and react.js share a base. */
    private static function base(string $token): string
    {
        $token = (string) preg_replace('/^(.{3,}?)\.?js$/u', '$1', $token);

        return mb_strlen($token) > 3 && str_ends_with($token, 's') ? mb_substr($token, 0, -1) : $token;
    }
}

<?php

namespace App\Services\Translation;

/**
 * Swaps spans that must leave a provider call untouched for opaque ⟦n⟧
 * tokens and restores them afterwards:
 *  - URLs, email addresses and phone numbers, so contacts are never sent and
 *    come back verbatim (FR-431);
 *  - glossary terms, so brand/technology names are never translated (FR-415);
 *  - optionally Laravel `:name` placeholders and HTML tags/entities, for
 *    catalogue strings (FR-412).
 *
 * Tokens are numbered in masking order: markup (catalogue only), URLs,
 * emails, phones, placeholders (catalogue only), then glossary terms. Markup
 * goes first so a URL inside a tag attribute stays part of the tag's token.
 * A number that already appears in the text as a literal ⟦n⟧ is skipped.
 *
 * Contact detection leans towards masking: a number that only looks like a
 * phone is still restored verbatim, while an unmasked contact would reach the
 * provider.
 */
final class TextMasker
{
    // One host label: letters/digits in any script, inner hyphens allowed.
    private const LABEL = '[\p{L}\p{N}](?:[\p{L}\p{N}\-]*[\p{L}\p{N}])?';

    // Top-level domain: punycode (xn--p1ai) or 2+ letters in any script (рф).
    private const TLD = '(?:xn--[a-z0-9\-]*[a-z0-9]|\p{L}{2,})';

    // A URL path or query ends before trailing sentence punctuation.
    private const URL_TAIL = '[^\s<>"⟦⟧]*[^\s<>"⟦⟧.,;:!?)\]}\'"]';

    // One of:
    //  - a URL with any RFC 3986 scheme ("https://", "ftp://", "tg://",
    //    "viber://chat?number=…") or starting with "www.";
    //  - a protocol-relative URL ("//cdn.acme.md/form"), whose host needs a
    //    dot and a top-level domain so a comment such as "// note" is text;
    //  - a scheme-less host such as "acme.md/careers" or "t.me/acme_hr".
    //    It must not start inside a word, an email ("@") or a path, and must
    //    not run into an email's "@"; whether it is masked is decided in
    //    isUrl().
    // "mailto:" and "tel:" have no "//": their address or number is masked by
    // EMAIL or PHONE.
    private const URL = '/(?:[a-z][a-z0-9+.\-]*:\/\/|www\.)'.self::URL_TAIL
        .'|(?<![\p{L}\p{N}_.:\/\-⟦])\/\/(?:'.self::LABEL.'\.)+'.self::TLD
        .'(?::\d{2,5})?(?:\/(?:'.self::URL_TAIL.')?)?(?![\p{L}\p{N}_@\-])'
        .'|(?<![\p{L}\p{N}_.@\/\-⟦])(?:'.self::LABEL.'\.)+(?<tld>'.self::TLD.')'
        .'(?::\d{2,5})?(?<path>\/(?:'.self::URL_TAIL.')?)?(?![\p{L}\p{N}_@\-])/iu';

    // Unicode local part and domain, so "ivan@почта.рф" is masked too.
    private const EMAIL = '/[\p{L}\p{N}._%+\-]+@(?:'.self::LABEL.'\.)+'.self::TLD.'(?![\p{L}\p{N}\-])/iu';

    // A run of digits and phone separators starting with "+<digit>", "(<area>)"
    // or a digit; isPhone() then requires at least 7 digits and leaves
    // salary/year ranges and calendar dates alone. There is no upper bound:
    // two phones joined by " - " or a long account number is masked whole.
    private const PHONE = '/(?<![\w+⟦])(?:\+\s?\d|\(\d{1,4}\)|\d)[\d \t().\-]*\d(?![\w⟧])/u';

    // Ascending "from - to" amounts of equal length: "2000 - 3000", "1500-2500",
    // "25 000 - 35 000", "2024-2026".
    private const RANGE = '/^([1-9]\d{2,5}|[1-9]\d{0,2} \d{3}) ?- ?([1-9]\d{2,5}|[1-9]\d{0,2} \d{3})$/';

    // "01.02.2026", "1-2-2026" (day.month.year) and ISO "2026-02-01".
    private const DATE = '/^(?:(0?[1-9]|[12]\d|3[01])([.\-])(0?[1-9]|1[0-2])\2(?:19|20)\d{2}|(?:19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]))$/';

    // HTML tags (opening, closing, self-closing) and named/numeric entities.
    private const MARKUP = '/<\/?[A-Za-z][A-Za-z0-9\-]*(?:\s[^<>]*)?\/?>|&(?:[A-Za-z][A-Za-z0-9]*|#\d+|#[xX][0-9A-Fa-f]+);/';

    private const PLACEHOLDER = '/:([A-Za-z_][A-Za-z0-9_]*)/';

    private const TOKEN = '/⟦\d+⟧/u';

    // TLDs that mark a bare host without a path ("acme.md", "jobs.ro") as a
    // URL. Lower-case only, so words such as "ASP.NET" are not taken for hosts.
    private const KNOWN_TLDS = [
        // Generic.
        'com', 'net', 'org', 'info', 'biz', 'io', 'co', 'ai', 'app', 'dev', 'me', 'tv', 'cc', 'eu',
        'edu', 'gov', 'int', 'jobs', 'pro', 'tech', 'online', 'site', 'store', 'shop', 'xyz', 'cloud',
        'page', 'link', 'digital', 'agency', 'team', 'careers', 'work', 'global', 'group', 'company',
        // Country codes for the region and common employer locations.
        'md', 'ro', 'ru', 'ua', 'by', 'kz', 'uz', 'ge', 'am', 'az', 'pl', 'cz', 'sk', 'hu', 'bg', 'rs',
        'lt', 'lv', 'ee', 'de', 'at', 'ch', 'fr', 'it', 'es', 'pt', 'nl', 'be', 'lu', 'uk', 'ie', 'se',
        'no', 'fi', 'dk', 'gr', 'tr', 'il', 'us', 'ca', 'au', 'nz', 'in', 'cn', 'jp', 'kr', 'sg',
        // Internationalised.
        'рф', 'укр', 'бел', 'қаз', 'срб', 'xn--p1ai',
    ];

    public function __construct(
        private readonly ?Glossary $glossary = null,
        private readonly bool $maskPlaceholders = false,
        private readonly bool $maskMarkup = false,
    ) {}

    /**
     * Masker for interface catalogue strings: also protects `:name`
     * placeholders and HTML markup tokens.
     */
    public static function forCatalogue(?Glossary $glossary = null): self
    {
        return new self($glossary, maskPlaceholders: true, maskMarkup: true);
    }

    public function mask(string $text): MaskedText
    {
        $tokens = [];

        // A ⟦n⟧ sequence already in the text is left as it is and its number
        // is never issued, so restoring cannot replace it with a masked span.
        preg_match_all(self::TOKEN, $text, $literal);
        $taken = array_flip($literal[0]);
        $next = 0;

        $swap = function (array $match) use (&$tokens, &$next, $taken): string {
            do {
                $token = '⟦'.$next++.'⟧';
            } while (isset($taken[$token]));

            $tokens[$token] = $match[0];

            return $token;
        };

        if ($this->maskMarkup) {
            $text = preg_replace_callback(self::MARKUP, $swap, $text);
        }

        $text = preg_replace_callback(
            self::URL,
            static fn (array $match): string => self::isUrl($match) ? $swap($match) : $match[0],
            $text,
        );
        $text = preg_replace_callback(self::EMAIL, $swap, $text);
        $text = preg_replace_callback(
            self::PHONE,
            static fn (array $match): string => self::isPhone($match[0]) ? $swap($match) : $match[0],
            $text,
        );

        if ($this->maskPlaceholders) {
            $text = preg_replace_callback(self::PLACEHOLDER, $swap, $text);
        }

        $pattern = $this->glossary?->pattern();
        if ($pattern !== null) {
            $text = preg_replace_callback($pattern, $swap, $text);
        }

        return new MaskedText($text, $tokens);
    }

    /**
     * Put every original span back. This does not check the text: a caller
     * restoring provider output first rejects it unless
     * MaskedText::tokensIntact() holds, because a dropped, duplicated or
     * unknown token is invisible once restored.
     */
    public function unmask(string $text, MaskedText $masked): string
    {
        return $masked->tokens === [] ? $text : strtr($text, $masked->tokens);
    }

    /**
     * True when a ⟦n⟧ token survived restoration — such text must never be
     * stored or shown (FR-404, FR-431).
     */
    public static function containsTokens(string $text): bool
    {
        return preg_match(self::TOKEN, $text) === 1;
    }

    /**
     * The placeholder multiset of a string as a sorted list of names, used to
     * reject machine output whose placeholders differ from the source (FR-412).
     *
     * @return list<string>
     */
    public static function placeholders(string $text): array
    {
        preg_match_all(self::PLACEHOLDER, $text, $matches);
        $names = $matches[1];
        sort($names, SORT_STRING);

        return $names;
    }

    /**
     * The markup multiset of a string (HTML tags and entities, verbatim) as a
     * sorted list, used to reject machine output that dropped, added or
     * altered markup (FR-412).
     *
     * @return list<string>
     */
    public static function markup(string $text): array
    {
        preg_match_all(self::MARKUP, $text, $matches);
        $tokens = $matches[0];
        sort($tokens, SORT_STRING);

        return $tokens;
    }

    /**
     * A scheme or "www." match is always a URL; a bare host only with a path
     * ("t.me/acme_hr") or a known top-level domain ("acme.md").
     *
     * @param  array<int|string, string>  $match
     */
    private static function isUrl(array $match): bool
    {
        $tld = $match['tld'] ?? '';

        return $tld === ''
            || ($match['path'] ?? '') !== ''
            || in_array($tld, self::KNOWN_TLDS, true);
    }

    private static function isPhone(string $span): bool
    {
        $digits = strlen((string) preg_replace('/\D/', '', $span));

        if ($digits < 7 || preg_match(self::DATE, $span) === 1) {
            return false;
        }

        if (preg_match(self::RANGE, $span, $range) === 1) {
            $from = str_replace(' ', '', $range[1]);
            $to = str_replace(' ', '', $range[2]);

            return ! (strlen($from) === strlen($to) && (int) $from < (int) $to);
        }

        return true;
    }
}

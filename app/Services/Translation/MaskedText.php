<?php

namespace App\Services\Translation;

/**
 * Text with sensitive or untranslatable spans swapped for ⟦n⟧ tokens, plus
 * the token → original map needed to restore them (FR-415, FR-431).
 */
final readonly class MaskedText
{
    private const TOKEN = '/⟦\d+⟧/u';

    /**
     * @param  array<string, string>  $tokens  token (e.g. "⟦0⟧") => original span
     */
    public function __construct(
        public string $text,
        public array $tokens,
    ) {}

    /**
     * Token integrity of a provider's output, checked before anything is
     * restored: every token sent must come back exactly once and no other
     * ⟦n⟧ sequence may appear. Once restored, a dropped, duplicated or
     * replaced glossary term, contact, placeholder or markup token can no
     * longer be told apart from translated text (FR-412, FR-415, FR-431).
     *
     * The comparison is against the ⟦n⟧ sequences of the masked text, which
     * are the issued tokens (once each) plus any literal ⟦n⟧ the source
     * already carried, so a literal must survive the provider unchanged too.
     */
    public function tokensIntact(string $output): bool
    {
        return self::tokenMultiset($output) === self::tokenMultiset($this->text);
    }

    /**
     * @return list<string>
     */
    private static function tokenMultiset(string $text): array
    {
        preg_match_all(self::TOKEN, $text, $matches);
        $tokens = $matches[0];
        sort($tokens, SORT_STRING);

        return $tokens;
    }
}

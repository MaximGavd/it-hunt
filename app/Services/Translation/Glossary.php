<?php

namespace App\Services\Translation;

/**
 * Never-translated terms (brand and technology names) from
 * config('translation.glossary'). Applied alike by the i18n:fill command and
 * by content translation through TextMasker (FR-415).
 */
final class Glossary
{
    /** @var list<string> */
    private array $terms;

    /**
     * @param  iterable<mixed>  $terms
     */
    public function __construct(iterable $terms)
    {
        $unique = [];
        foreach ($terms as $term) {
            $term = is_string($term) ? trim($term) : '';
            if ($term !== '' && ! in_array($term, $unique, true)) {
                $unique[] = $term;
            }
        }

        $this->terms = $unique;
    }

    public static function fromConfig(): self
    {
        return new self((array) config('translation.glossary', []));
    }

    /**
     * @return list<string>
     */
    public function terms(): array
    {
        return $this->terms;
    }

    /**
     * Case-sensitive whole-word pattern, longest term first so "JavaScript"
     * wins over "Java". Null when the glossary is empty.
     */
    public function pattern(): ?string
    {
        if ($this->terms === []) {
            return null;
        }

        $terms = $this->terms;
        usort($terms, static fn (string $a, string $b): int => mb_strlen($b) <=> mb_strlen($a));

        $alternation = implode('|', array_map(static fn (string $term): string => preg_quote($term, '/'), $terms));

        return '/(?<![\w.\-])(?:'.$alternation.')(?![\w\-])/u';
    }
}

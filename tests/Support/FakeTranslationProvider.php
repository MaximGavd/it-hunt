<?php

namespace Tests\Support;

use App\Services\Translation\TranslationProvider;
use App\Services\Translation\TranslationUnavailable;
use Closure;
use Throwable;

/**
 * Test double for the machine-translation boundary. Records every payload it
 * receives and answers with a visible prefix ("[ro] …") that keeps ⟦n⟧
 * tokens, newlines and everything else intact, claiming `$sourceLocale` as
 * the detected source language.
 */
class FakeTranslationProvider implements TranslationProvider
{
    /** @var list<array{texts: list<string>, target: string}> */
    public array $calls = [];

    public ?Throwable $throws = null;

    /** @var (Closure(string, string): string)|null  maps (text, target) to the provider's answer */
    public ?Closure $answer = null;

    public function __construct(public string $sourceLocale = 'ro') {}

    public function translate(array $texts, string $targetLocale): array
    {
        $this->calls[] = ['texts' => array_values($texts), 'target' => $targetLocale];

        if ($this->throws !== null) {
            throw $this->throws;
        }

        return array_map(fn (string $text) => [
            'text' => $this->answer !== null
                ? ($this->answer)($text, $targetLocale)
                : ($this->sourceLocale === $targetLocale ? $text : "[{$targetLocale}] {$text}"),
            'source_locale' => $this->sourceLocale,
        ], array_values($texts));
    }

    public function failWith(string $message = 'timeout'): self
    {
        $this->throws = new TranslationUnavailable($message);

        return $this;
    }

    public function callCount(): int
    {
        return count($this->calls);
    }

    /** Every text sent, across calls, as one flat list. */
    public function sentTexts(): array
    {
        return array_merge(...array_column($this->calls, 'texts') ?: [[]]);
    }
}

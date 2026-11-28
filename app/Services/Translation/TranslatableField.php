<?php

namespace App\Services\Translation;

use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;

/**
 * One piece of employer-published prose that may be machine-translated.
 *
 * The allow-list lives here, so no other model or field can reach
 * ContentTranslator or a provider: Talent profiles, resumes, cover notes,
 * application notes and messages are never constructible (FR-430, NFR-402).
 * Instances are built by controllers from stored values, never from request
 * input.
 */
final readonly class TranslatableField
{
    /** Morph alias => translatable fields (data-model.md, research.md §6). */
    public const ALLOWED = [
        'vacancy' => ['title', 'description'],
        'company' => ['description'],
    ];

    public function __construct(
        public string $type,
        public int $id,
        public string $field,
        public string $text,
    ) {
        if (! in_array($field, self::ALLOWED[$type] ?? [], true)) {
            throw new InvalidArgumentException("Field [{$type}.{$field}] may not be machine-translated.");
        }
    }

    /**
     * The current value of `$field` on a Vacancy or Company; any other model
     * is refused through its morph class.
     */
    public static function for(Model $model, string $field): self
    {
        return new self(
            $model->getMorphClass(),
            (int) $model->getKey(),
            $field,
            (string) $model->getAttribute($field),
        );
    }

    /** Page-prop and cache key, e.g. "vacancy:42:description" (contracts/content-translation.md). */
    public function key(): string
    {
        return "{$this->type}:{$this->id}:{$this->field}";
    }

    /** sha256 of the exact source text: a row is valid only while this matches (FR-423). */
    public function hash(): string
    {
        return hash('sha256', $this->text);
    }

    public function isBlank(): bool
    {
        return trim($this->text) === '';
    }
}

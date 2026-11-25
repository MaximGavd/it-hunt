<?php

namespace App\Models\Concerns;

use App\Models\ContentTranslation;
use App\Models\ContentTranslationOwnerBuilder;
use Illuminate\Database\Eloquent\Relations\MorphMany;

/**
 * Cached machine translations of a record's public prose (spec 005).
 *
 * Only Vacancy and Company use it, matching the allow-list in
 * ContentTranslator (FR-430). Cached rows are deleted when the record is
 * permanently deleted (FR-433); a soft delete keeps them, since the record
 * can be restored.
 *
 * `content_translations` is polymorphic, so no foreign key can cascade into
 * it and three paths delete a record permanently:
 *  - Model::forceDelete(): the `forceDeleted` hook below.
 *  - Query builder forceDelete(): fires no model events; covered by
 *    ContentTranslationOwnerBuilder.
 *  - A database-level cascade (Company -> vacancies.company_id): fires no
 *    events either; Company hooks its own `forceDeleting` to clear its
 *    vacancies' rows first. Any new FK cascade into an owner of translations
 *    needs the same treatment, as does a raw DB::table() delete.
 */
trait HasContentTranslations
{
    public static function bootHasContentTranslations(): void
    {
        static::forceDeleted(function ($model): void {
            $model->contentTranslations()->delete();
        });
    }

    /** @param  \Illuminate\Database\Query\Builder  $query */
    public function newEloquentBuilder($query): ContentTranslationOwnerBuilder
    {
        return new ContentTranslationOwnerBuilder($query);
    }

    public function contentTranslations(): MorphMany
    {
        return $this->morphMany(ContentTranslation::class, 'translatable');
    }
}

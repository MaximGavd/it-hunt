<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Eloquent builder for models that own cached content translations
 * (HasContentTranslations, spec 005 FR-433).
 *
 * A query-builder forceDelete() never fires model events, so the `forceDeleted`
 * hook of the trait does not see it. This builder deletes the owned
 * `content_translations` rows first, in the same transaction, then runs the
 * ordinary delete. Soft deletes are untouched: the cache stays for a record
 * that can be restored.
 *
 * @extends Builder<Model>
 */
class ContentTranslationOwnerBuilder extends Builder
{
    public function forceDelete()
    {
        $model = $this->getModel();

        return DB::transaction(function () use ($model) {
            // Same rows the parent would delete: scopes are not applied to a force delete.
            $ids = $this->query->clone()->pluck($model->getQualifiedKeyName());

            foreach ($ids->chunk(500) as $chunk) {
                ContentTranslation::query()
                    ->where('translatable_type', $model->getMorphClass())
                    ->whereIn('translatable_id', $chunk->all())
                    ->delete();
            }

            return parent::forceDelete();
        });
    }
}

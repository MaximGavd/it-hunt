<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/**
 * Cached machine translation of one public field (spec 005, data-model.md).
 *
 * One row per record, field and target language. It is served only while
 * `source_hash` equals the sha256 of the field's current value (FR-423) and
 * holds `text = null` when the provider found the source already written in
 * the target language (FR-424). Rows are written exclusively by
 * ContentTranslator and never feed anything but Talent-facing display
 * (FR-427).
 */
class ContentTranslation extends Model
{
    protected $table = 'content_translations';

    protected $fillable = [
        'translatable_type', 'translatable_id', 'field', 'locale',
        'source_hash', 'source_locale', 'text', 'provider',
    ];

    public function translatable(): MorphTo
    {
        return $this->morphTo();
    }
}

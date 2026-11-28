<?php

namespace App\Models;

use App\Models\Concerns\HasContentTranslations;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Company extends Model
{
    use HasContentTranslations, SoftDeletes;

    protected $table = 'companies';

    protected static function booted(): void
    {
        // vacancies.company_id cascades in the database, which fires no model
        // events, so the vacancies' cached translations (FR-433) are cleared
        // here, before the cascade removes the rows they belong to.
        static::forceDeleting(function (Company $company): void {
            ContentTranslation::query()
                ->where('translatable_type', (new Vacancy)->getMorphClass())
                ->whereIn('translatable_id', Vacancy::withTrashed()->where('company_id', $company->id)->select('id'))
                ->delete();
        });
    }

    protected $fillable = [
        'name', 'slug', 'description', 'size', 'website', 'logo_path',
        'mail', 'tel', 'verification_status', 'verified_at',
    ];

    protected function casts(): array
    {
        return ['verified_at' => 'datetime'];
    }

    public function isVerified(): bool
    {
        return $this->verification_status === 'verified';
    }

    public function vacancies(): HasMany
    {
        return $this->hasMany(Vacancy::class);
    }

    public function members(): HasMany
    {
        return $this->hasMany(CompanyMember::class);
    }

    public function responseTemplates(): HasMany
    {
        return $this->hasMany(ResponseTemplate::class);
    }

    /** Company default template for a one-click action type (FR-026). */
    public function defaultTemplate(string $type): ?ResponseTemplate
    {
        return $this->responseTemplates()
            ->where('type', $type)
            ->orderByDesc('is_default')
            ->first();
    }

    /** Seed the customizable per-company message templates (FR-025/FR-026). */
    public function ensureDefaultTemplates(): void
    {
        $defaults = [
            'invite' => [
                'subject' => 'Interview invitation — {vacancy}',
                'body' => "Thank you for applying for the {vacancy} position at {company}.\n\n".
                    'We would like to invite you to an interview. We will contact you shortly to arrange a convenient time.',
            ],
            'request_info' => [
                'subject' => 'Additional information needed — {vacancy}',
                'body' => "Thank you for your application for the {vacancy} position at {company}.\n\n".
                    'Could you share a bit more information about your experience so we can proceed with the review?',
            ],
            'advance' => [
                'subject' => 'Your application moved forward — {vacancy}',
                'body' => "Good news! Your application for the {vacancy} position at {company} has moved to the next stage.\n\n".
                    'We will be in touch with the next steps.',
            ],
            'reject' => [
                'subject' => 'Your application — {vacancy}',
                'body' => "Thank you for your interest in this position and for taking the time to apply.\n\n".
                    'After reviewing your application, we have decided to move forward with candidates whose experience more closely matches the current requirements of this role.'."\n\n".
                    'We truly appreciate your interest in our company and encourage you to apply for future opportunities that align with your background.'."\n\n".
                    'We wish you every success in your career.',
            ],
        ];

        foreach ($defaults as $type => $content) {
            $this->responseTemplates()->firstOrCreate(
                ['type' => $type, 'is_default' => true],
                ['subject' => $content['subject'], 'body' => $content['body']],
            );
        }
    }

    /** Legacy relation retained during the Service → Vacancy migration. */
    public function services(): HasMany
    {
        return $this->hasMany(Service::class);
    }
}

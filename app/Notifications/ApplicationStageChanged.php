<?php

namespace App\Notifications;

use App\Models\Application;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Email telling an applicant what the employer did with their application
 * (spec 001 FR-025/FR-026, localized by spec 005 FR-450–452).
 *
 * The language is never read here: Laravel renders `toMail()` in the locale
 * resolved at send time. Registered Talent use `User::preferredLocale()`; guest
 * sends set `->locale($application->locale ?? 'en')` on the notification.
 * Interface text goes through `__()` as whole sentences; the vacancy title,
 * company name and the employer-written message stay raw (FR-442).
 */
class ApplicationStageChanged extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        private readonly int $applicationId,
        private readonly string $action,
        private readonly string $stage,
        private readonly string $vacancy,
        private readonly ?string $company,
        private readonly string $message,
        private readonly ?string $recipientName = null,
    ) {}

    public static function for(Application $application, string $action, string $message): self
    {
        $vacancy = $application->vacancy;
        $profile = $application->candidateProfile;

        return new self(
            $application->id,
            $action,
            $application->stage,
            $vacancy->title,
            $vacancy->company?->name,
            $message,
            $profile?->user?->name ?? $application->guest_name,
        );
    }

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $company = $this->company ?? __('the employer');
        $params = ['vacancy' => $this->vacancy, 'company' => $company];

        $mail = (new MailMessage)
            ->subject(__('Update on your application for :vacancy', $params))
            ->greeting($this->recipientName !== null
                ? __('Hello, :name!', ['name' => $this->recipientName])
                : __('Hello!'))
            ->line($this->summary($params));

        if ($this->message !== '') {
            // Employer-authored text (or their default template); placeholders are
            // filled with the recipient-language fallback for a missing company.
            $mail->line(strtr($this->message, [
                '{vacancy}' => $this->vacancy,
                '{company}' => $company,
            ]));
        }

        return $mail->salutation(__('Regards, :app', ['app' => config('app.name')]));
    }

    /**
     * One whole sentence per action/stage so each language can inflect it (FR-405).
     *
     * @param  array{vacancy: string, company: string}  $params
     */
    private function summary(array $params): string
    {
        return match ($this->action) {
            'reject' => __('The employer has decided not to move forward with your application for :vacancy at :company.', $params),
            'invite' => __('You have been invited to an interview for :vacancy at :company.', $params),
            'request_info' => __(':company needs more information about your application for :vacancy.', $params),
            default => match ($this->stage) {
                'screening' => __('Your application for :vacancy at :company moved to screening.', $params),
                'interview' => __('Your application for :vacancy at :company moved to interview.', $params),
                'offer' => __('Your application for :vacancy at :company moved to offer.', $params),
                'hired' => __('Your application for :vacancy at :company moved to hired.', $params),
                default => __('Your application for :vacancy at :company has been updated.', $params),
            },
        };
    }
}

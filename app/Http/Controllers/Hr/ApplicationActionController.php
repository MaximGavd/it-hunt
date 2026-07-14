<?php

namespace App\Http\Controllers\Hr;

use App\Http\Controllers\Controller;
use App\Models\Application;
use App\Models\ApplicationStageEvent;
use App\Models\AuditLog;
use App\Models\Notification;
use App\Models\ResponseTemplate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * One-click HR stage actions (spec 001 T035/T037, FR-025/FR-026):
 * invite | request_info | advance | reject. Every action records a stage event,
 * notifies registered candidates using the (customizable) company template,
 * and writes an audit log entry.
 */
class ApplicationActionController extends Controller
{
    private const CHAIN = ['applied', 'screening', 'interview', 'offer', 'hired'];

    public function store(Request $request, Application $application): RedirectResponse
    {
        $this->authorize('manage', $application);

        $validated = $request->validate([
            'action' => ['required', 'in:invite,request_info,advance,reject'],
            'template_id' => ['nullable', 'integer', 'exists:response_templates,id'],
            'message' => ['nullable', 'string', 'max:5000'],
        ]);

        $action = $validated['action'];
        $fromStage = $application->stage;
        $toStage = $this->nextStage($action, $fromStage);

        if ($toStage !== $fromStage) {
            $application->update(['stage' => $toStage]);
        }

        $template = $this->resolveTemplate($application, $action, $validated['template_id'] ?? null);

        ApplicationStageEvent::create([
            'application_id' => $application->id,
            'from_stage' => $fromStage,
            'to_stage' => $toStage,
            'actor_user_id' => $request->user()->id,
            'template_id' => $template?->id,
            'created_at' => now(),
        ]);

        $this->notifyCandidate($application, $action, $validated['message'] ?? null, $template);

        AuditLog::record("application.{$action}", $application, $request->user()->id, [
            'from' => $fromStage,
            'to' => $toStage,
        ]);

        return back()->with('success', match ($action) {
            'reject' => 'Candidate declined and notified respectfully.',
            'invite' => 'Interview invitation sent.',
            'request_info' => 'Information request sent.',
            default => 'Application moved to '.$toStage.'.',
        });
    }

    private function nextStage(string $action, string $current): string
    {
        return match ($action) {
            'reject' => 'rejected',
            'invite' => 'interview',
            'advance' => self::CHAIN[min(array_search($current, self::CHAIN, true) + 1, count(self::CHAIN) - 1)] ?? $current,
            default => $current, // request_info keeps the stage
        };
    }

    private function resolveTemplate(Application $application, string $action, ?int $templateId): ?ResponseTemplate
    {
        if ($templateId !== null) {
            // Only templates belonging to the vacancy's company may be used.
            return ResponseTemplate::where('id', $templateId)
                ->where('company_id', $application->vacancy->company_id)
                ->first();
        }

        return $application->vacancy->company?->defaultTemplate($action);
    }

    private function notifyCandidate(Application $application, string $action, ?string $custom, ?ResponseTemplate $template): void
    {
        // Guests have no account; email delivery is a later polish task (T058/mailer).
        $userId = $application->candidateProfile?->user_id;
        if ($userId === null) {
            return;
        }

        $body = $custom ?? $template?->body ?? '';
        $body = strtr($body, [
            '{vacancy}' => $application->vacancy->title,
            '{company}' => $application->vacancy->company?->name ?? 'the employer',
        ]);

        Notification::create([
            'user_id' => $userId,
            'type' => "application.{$action}",
            'data' => [
                'application_id' => $application->id,
                'vacancy' => $application->vacancy->title,
                'company' => $application->vacancy->company?->name,
                'stage' => $application->stage,
                'message' => $body,
            ],
        ]);
    }
}

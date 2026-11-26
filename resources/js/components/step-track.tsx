import { useT } from '@/lib/i18n';
import { stageLabel, stepStates, type StepState } from '@/lib/labels';
import { cn } from '@/lib/utils';

interface StepTrackProps {
    /** `applications.stage`; `rejected` switches to the rejected variant. */
    stage: string | null | undefined;
    /** For a rejected application, the last stage it reached; defaults to the first step. */
    reachedStage?: string | null;
    className?: string;
}

const dotClass: Record<StepState, string> = {
    done: 'bg-success border-success text-background',
    current: 'bg-brand border-brand text-brand-foreground',
    rejected: 'bg-destructive border-destructive text-background',
    upcoming: 'bg-card border-border text-text-secondary',
};

/** Five-step application progress: applied, screening, interview, offer, hired. */
export default function StepTrack({ stage, reachedStage, className }: StepTrackProps) {
    const { t } = useT();
    const steps = stepStates(stage, reachedStage);

    return (
        <ol data-slot="step-track" data-rejected={stage === 'rejected' ? '' : undefined} className={cn('flex w-full items-start', className)}>
            {steps.map((step, index) => {
                const status =
                    step.state === 'done'
                        ? t('Completed')
                        : step.state === 'current'
                          ? t('Current step')
                          : step.state === 'rejected'
                            ? t('Rejected')
                            : '';
                const last = index === steps.length - 1;

                return (
                    <li
                        key={step.stage}
                        aria-current={step.state === 'current' ? 'step' : undefined}
                        className="flex flex-1 flex-col gap-2 last:flex-none"
                    >
                        <div className="flex items-center">
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'num flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                                    dotClass[step.state],
                                )}
                            >
                                {step.state === 'rejected' ? '×' : index + 1}
                            </span>
                            {last ? null : (
                                <span
                                    aria-hidden="true"
                                    className={cn('mx-1 h-0.5 flex-1 rounded-full', step.state === 'done' ? 'bg-success' : 'bg-border')}
                                />
                            )}
                        </div>
                        <span
                            className={cn(
                                'text-xs',
                                step.state === 'upcoming' ? 'text-text-secondary' : 'text-foreground font-medium',
                                step.state === 'rejected' && 'text-destructive',
                            )}
                        >
                            {stageLabel(step.stage, t)}
                            {status ? <span className="sr-only">{`, ${status}`}</span> : null}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

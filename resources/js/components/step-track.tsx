import { progressSteps, type ProgressStep } from '@/lib/applications';
import { useT } from '@/lib/i18n';
import { stageLabel } from '@/lib/labels';
import { cn } from '@/lib/utils';

interface StepTrackProps {
    /** `applications.stage`; `rejected` switches to the rejected variant. */
    stage: string | null | undefined;
    /** For a rejected application, the last stage it reached; defaults to the second step, as on the board. */
    reachedStage?: string | null;
    className?: string;
}

const barClass: Record<ProgressStep['state'], string> = {
    done: 'bg-[#f4f4f6]',
    current: 'bg-[#fb3d46]',
    passed: 'bg-[#45454f]',
    rejected: 'bg-[#45454f]',
    upcoming: 'bg-[#22222b]',
};

const labelClass: Record<ProgressStep['state'], string> = {
    done: 'text-[#c9c9d1]',
    current: 'text-[#f4f4f6]',
    passed: 'text-[#8b8b96]',
    rejected: 'text-[#8b8b96]',
    upcoming: 'text-[#8b8b96]',
};

/** Five-bar application progress of the My applications board: applied, screening, interview, offer, hired. */
export default function StepTrack({ stage, reachedStage, className }: StepTrackProps) {
    const { t } = useT();
    const steps = progressSteps(stage, reachedStage);

    return (
        <ol
            aria-label={t('Progress')}
            data-slot="step-track"
            data-rejected={stage === 'rejected' ? '' : undefined}
            className={cn('m-0 grid list-none [grid-template-columns:repeat(5,minmax(0,1fr))] gap-1.5 p-0', className)}
        >
            {steps.map((step) => {
                const status = step.state === 'done' ? t('Completed') : step.state === 'current' ? t('Current step') : '';

                return (
                    <li key={step.stage} aria-current={step.state === 'current' ? 'step' : undefined} className="flex flex-col gap-2">
                        <span aria-hidden="true" className={cn('block h-1 rounded-[2px]', barClass[step.state])} />
                        <span className={cn('text-xs', labelClass[step.state])}>
                            {stageLabel(step.stage, t)}
                            {status ? <span className="sr-only">{`, ${status}`}</span> : null}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

import { registerBrandCopy } from '@/lib/auth-content';
import { useT } from '@/lib/i18n';

/**
 * Brand panel content of the Register page (board `Register.dc.html`, candidate side). The
 * onboarding steps are a static illustration and the panel is `aria-hidden`.
 */
export default function RegisterBrand() {
    const { t } = useT();
    const copy = registerBrandCopy(t);

    return (
        <>
            <ol
                data-slot="auth-register-steps"
                className="m-0 flex w-[360px] max-w-full list-none flex-col gap-3.5 rounded-[18px] border border-white/[0.09] bg-[rgba(26,26,34,0.82)] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur-[16px]"
            >
                {copy.steps.map((step, index) => (
                    <li key={step.number} className={`flex items-center gap-3 text-sm ${index === 0 ? '' : 'text-[#c9c9d1]'}`}>
                        <span
                            className={`flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold ${index === 0 ? 'bg-[var(--brand-red)]' : 'bg-[#262630]'}`}
                        >
                            {step.number}
                        </span>
                        {step.label}
                    </li>
                ))}
            </ol>

            <p className="font-display max-w-[420px] text-center text-[30px] leading-[1.15] font-semibold tracking-[-0.02em]">
                {copy.headlineLead}{' '}
                <span className="font-accent text-accent-blue text-[length:inherit] font-normal italic">{copy.headlineAccent}</span>
            </p>
        </>
    );
}

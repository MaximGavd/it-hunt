import { registerEmployerBrandCopy } from '@/lib/auth-content';
import { useT } from '@/lib/i18n';

/**
 * Brand panel content of the Register page for the "Hiring" choice (board `Register.dc.html`,
 * employer side). The applicants are invented sample content and the panel is `aria-hidden`.
 */
export default function RegisterEmployerBrand() {
    const { t } = useT();
    const copy = registerEmployerBrandCopy(t);

    return (
        <>
            <div
                data-slot="auth-register-applicants"
                className="flex w-[360px] max-w-full flex-col gap-2.5 rounded-[18px] border border-white/[0.09] bg-[rgba(26,26,34,0.82)] p-[18px] shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur-[16px]"
            >
                <span className="font-mono text-xs font-medium text-[#8b8b96]">{copy.cardTitle}</span>
                {copy.applicants.map((applicant) => (
                    <div key={applicant.name} className="flex items-center justify-between rounded-[10px] bg-[#0f0f14] px-3 py-2.5 text-sm">
                        {applicant.name}
                        <span className="font-mono text-[13px] font-semibold" style={{ color: applicant.tone }}>
                            {applicant.score}%
                        </span>
                    </div>
                ))}
            </div>

            <p className="font-display max-w-[420px] text-center text-[30px] leading-[1.15] font-semibold tracking-[-0.02em]">
                {copy.headlineLead}{' '}
                <span className="font-accent text-accent-blue text-[length:inherit] font-normal italic">{copy.headlineAccent}</span>
            </p>
        </>
    );
}

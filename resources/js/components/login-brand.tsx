import MatchRing from '@/components/match-ring';
import { loginBrandCopy } from '@/lib/auth-content';
import { useT } from '@/lib/i18n';

/**
 * Brand panel content of the Log in page (board `Login.dc.html`). The vacancy card is a static
 * illustration: Nordlane Software and the 94 score are invented, and the panel is `aria-hidden`.
 */
export default function LoginBrand() {
    const { t } = useT();
    const copy = loginBrandCopy(t);

    return (
        <>
            <div
                data-slot="auth-sample-match"
                className="flex w-[340px] max-w-full flex-col gap-4 rounded-[18px] border border-white/[0.09] bg-[rgba(26,26,34,0.82)] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur-[16px]"
            >
                <div className="flex items-center gap-3.5">
                    <span className="text-accent-blue-text font-display flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#1f2a44] text-[15px] font-semibold">
                        {copy.initials}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="font-display text-base font-semibold">{copy.jobTitle}</span>
                        <span className="text-muted-foreground text-[13px]">{copy.jobMeta}</span>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <MatchRing score={copy.score} category="excellent" aiScored size={52} ringWidth={5} valueClassName="text-[15px]" />
                    <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold text-[var(--match-excellent)]">{copy.matchLabel}</span>
                        <span className="text-text-secondary text-[13px]">{copy.matchReasons}</span>
                    </div>
                </div>
            </div>

            <div className="flex max-w-[420px] flex-col items-center gap-2.5 text-center">
                <p className="font-display text-[30px] leading-[1.15] font-semibold tracking-[-0.02em]">
                    {copy.headlineLead}{' '}
                    <span className="font-accent text-accent-blue text-[length:inherit] font-normal italic">{copy.headlineAccent}</span>
                </p>
                <p className="text-muted-foreground text-[15px]">{copy.subline}</p>
            </div>
        </>
    );
}

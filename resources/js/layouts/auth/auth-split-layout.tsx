import AppLogoIcon from '@/components/app-logo-icon';
import MatchBadge from '@/components/match-badge';
import MatchRing from '@/components/match-ring';
import { useT } from '@/lib/i18n';
import { Link } from '@inertiajs/react';
import { type PropsWithChildren, type ReactNode } from 'react';

interface AuthLayoutProps {
    title?: string;
    description?: string;
    /** Kept for existing callers: the boards use one 480 px form column for every auth page. */
    width?: 'sm' | 'md';
    /** Content of the brand panel. Without it the panel shows the generic sample match card. */
    brand?: ReactNode;
    /** Draws the dashed blue ring behind the brand content (Log in board). */
    dashedRing?: boolean;
    /** Register board stacks header and form 26 px apart, Log in 28 px. */
    tight?: boolean;
}

const DOT_GRID = {
    backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 0)',
    backgroundSize: '28px 28px',
} as const;

const RING = 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full';

/**
 * Split auth layout (boards: Login, Register): the form column on the left, the brand panel (hidden
 * below `lg`) on the right as a rounded card with a dot grid, concentric rings and a cross.
 */
export default function AuthSplitLayout({
    children,
    title,
    description,
    brand,
    dashedRing = false,
    tight = false,
}: PropsWithChildren<AuthLayoutProps>) {
    const { t } = useT();

    return (
        <div className="bg-background text-foreground grid min-h-dvh lg:grid-cols-2">
            <main className="box-border flex flex-col px-6 py-10">
                <Link
                    href={route('home')}
                    aria-label={t('IT-Hunt home')}
                    className="focus-visible:ring-accent-blue ml-[max(0px,calc(50%-240px))] flex self-start rounded-md outline-none focus-visible:ring-2"
                >
                    <AppLogoIcon width={152} height={36} aria-hidden="true" />
                </Link>

                <div className="flex flex-1 items-center justify-center py-12">
                    <div className={`flex w-full max-w-[480px] flex-col ${tight ? 'gap-[26px]' : 'gap-7'}`}>
                        <div className="flex flex-col gap-2.5">
                            <h1 className="font-display text-[40px] leading-[1.05] font-semibold tracking-[-0.03em]">{title}</h1>
                            <p className="text-muted-foreground text-base">{description}</p>
                        </div>
                        {children}
                    </div>
                </div>
            </main>

            <aside
                aria-hidden="true"
                data-slot="auth-brand-panel"
                className="relative m-4 hidden min-h-[560px] items-center justify-center overflow-hidden rounded-[28px] border border-[#1f1f28] bg-[#101016] lg:flex"
                style={DOT_GRID}
            >
                <div className={`${RING} size-[760px] border border-white/5`} />
                <div className={`${RING} size-[500px] border border-white/[0.07]`} />
                {dashedRing && <div className={`${RING} border-accent-blue/25 size-[260px] border border-dashed`} />}
                <div className="absolute top-1/2 right-0 left-0 h-px bg-white/5" />
                <div className="absolute top-0 bottom-0 left-1/2 w-px bg-white/5" />

                <div className="relative flex flex-col items-center gap-7 p-10">{brand ?? <DefaultBrand />}</div>
            </aside>
        </div>
    );
}

/** The generic panel content for pages whose board has not been matched yet. */
function DefaultBrand() {
    const { t } = useT();

    return (
        <>
            {/* Static illustration, not a real candidate or vacancy. */}
            <div data-slot="auth-sample-match" className="bg-card flex w-full max-w-xs items-center gap-4 rounded-xl border p-4 text-left shadow-xs">
                <MatchRing score={92} category="excellent" aiScored size={56} />
                <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{t('Frontend')}</div>
                    <div className="text-muted-foreground mb-2 truncate text-xs">{t('Sample preview, not real candidates')}</div>
                    <MatchBadge category="excellent" />
                </div>
            </div>

            <p className="font-display max-w-sm text-center text-3xl leading-tight font-semibold text-balance">
                {t('Every vacancy, ranked for you')}
            </p>
        </>
    );
}

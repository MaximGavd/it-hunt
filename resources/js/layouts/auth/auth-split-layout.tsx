import AppLogoIcon from '@/components/app-logo-icon';
import MatchBadge from '@/components/match-badge';
import MatchRing from '@/components/match-ring';
import ScopeBackdrop from '@/components/scope-backdrop';
import { useT } from '@/lib/i18n';
import { Link, usePage } from '@inertiajs/react';
import { type PropsWithChildren } from 'react';

interface AuthLayoutProps {
    title?: string;
    description?: string;
    /** Form column width: `sm` (default) for single-column forms, `md` when two fields sit side by side. */
    width?: 'sm' | 'md';
}

/** Split auth layout: the form column on the left, the brand panel (hidden below `lg`) on the right. */
export default function AuthSplitLayout({ children, title, description, width = 'sm' }: PropsWithChildren<AuthLayoutProps>) {
    const { name } = usePage<{ name: string }>().props;
    const { t } = useT();

    return (
        <div className="bg-background text-foreground grid min-h-dvh lg:grid-cols-2">
            <div className="flex w-full items-center justify-center px-6 py-10 sm:px-10">
                <div className={`flex w-full flex-col justify-center gap-6 ${width === 'md' ? 'max-w-md' : 'max-w-sm'}`}>
                    <Link
                        href={route('home')}
                        className="focus-visible:ring-ring/50 flex items-center justify-center self-center rounded-md outline-none focus-visible:ring-[3px]"
                    >
                        <AppLogoIcon className="text-foreground h-10 fill-current sm:h-12" />
                        <span className="sr-only">{name}</span>
                    </Link>
                    <div className="flex flex-col items-start gap-2 text-left sm:items-center sm:text-center">
                        <h1 className="font-display text-2xl font-semibold">{title}</h1>
                        <p className="text-muted-foreground text-sm text-balance">{description}</p>
                    </div>
                    {children}
                </div>
            </div>

            <aside data-slot="auth-brand-panel" className="bg-card relative hidden overflow-hidden border-l lg:block">
                <ScopeBackdrop className="flex h-full min-h-dvh flex-col items-center justify-center gap-10 p-12 text-center">
                    {/* Static illustration, not a real candidate or vacancy. */}
                    <div
                        aria-hidden="true"
                        data-slot="auth-sample-match"
                        className="bg-card flex w-full max-w-xs items-center gap-4 rounded-xl border p-4 text-left shadow-xs"
                    >
                        <MatchRing score={92} category="excellent" aiScored size={56} />
                        <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-semibold">{t('Frontend')}</div>
                            <div className="text-muted-foreground mb-2 truncate text-xs">{t('Sample preview, not real candidates')}</div>
                            <MatchBadge category="excellent" />
                        </div>
                    </div>

                    <p className="font-display max-w-sm text-3xl leading-tight font-semibold text-balance">{t('Every vacancy, ranked for you')}</p>
                </ScopeBackdrop>
            </aside>
        </div>
    );
}

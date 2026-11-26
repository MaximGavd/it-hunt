import AppLogoMark from './app-logo-mark';

/**
 * Sidebar logo (design-rules §3.3, decision Q2; AppSidebar board): 24×29 red cross mark and the
 * "ITHUNT" word in Space Grotesk 17 px bold, 10 px apart. When the sidebar collapses to icon mode,
 * only the cross remains — the text is hidden via the sidebar's collapsible group state.
 */
export default function AppLogo() {
    return (
        <div className="flex items-center gap-2.5">
            <AppLogoMark className="h-[29px] w-6 shrink-0" aria-hidden="true" />
            <span className="font-display text-foreground text-[17px] font-bold tracking-[0.02em] group-data-[collapsible=icon]:hidden">ITHUNT</span>
        </div>
    );
}

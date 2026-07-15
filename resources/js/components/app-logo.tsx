import AppLogoMark from './app-logo-mark';

/**
 * Sidebar logo (design-rules §3.3, decision Q2): red cross mark + "ITHunt" text.
 * When the sidebar collapses to icon mode, only the cross remains — the text is
 * hidden via the sidebar's collapsible group state.
 */
export default function AppLogo() {
    return (
        <div className="flex items-center gap-2">
            <AppLogoMark className="size-7 shrink-0" />
            <span className="text-base font-semibold text-foreground group-data-[collapsible=icon]:hidden">
                ITHUNT
            </span>
        </div>
    );
}

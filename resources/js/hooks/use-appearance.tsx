// The platform is dark-theme only (dashboard requirements 2026-07-14):
// the appearance switcher was removed and dark mode is forced everywhere.
export type Appearance = 'dark';

export function initializeTheme() {
    document.documentElement.classList.add('dark');
}

export function useAppearance() {
    return { appearance: 'dark' as Appearance, updateAppearance: () => undefined };
}

/** Pure helpers for the vacancy page Share button (spec 012 T009). */

/** The public page of a vacancy: `{origin}/jobs/{slug}`. */
export function vacancyPageUrl(origin: string, slug: string): string {
    return `${origin.replace(/\/+$/, '')}/jobs/${encodeURIComponent(slug)}`;
}

/** The part of `navigator` the copy reads, so tests can pass a stand-in. */
export interface ClipboardHost {
    clipboard?: { writeText: (text: string) => Promise<void> };
}

/** Copies `text` with the async clipboard API. Resolves `false` when it is missing or refuses. */
export async function copyText(text: string, host: ClipboardHost | undefined): Promise<boolean> {
    if (!host?.clipboard) return false;

    try {
        await host.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
}

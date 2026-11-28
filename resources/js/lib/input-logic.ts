/** Pure logic behind ChipInput and SegmentedControl, kept out of the components so it can be tested. */

/** Add the comma-separated tags in `draft` to `tags`: trimmed, non-empty, no case-insensitive duplicates. */
export function addChips(tags: readonly string[], draft: string): string[] {
    const next = [...tags];
    const seen = new Set(next.map((tag) => tag.toLowerCase()));

    for (const part of draft.split(',')) {
        const tag = part.trim();
        if (tag === '' || seen.has(tag.toLowerCase())) continue;
        seen.add(tag.toLowerCase());
        next.push(tag);
    }

    return next;
}

/** Drop the last tag (Backspace in an empty field). */
export function removeLastChip(tags: readonly string[]): string[] {
    return tags.slice(0, -1);
}

/** Index to focus after `key` in a radio group of `count` items, or null when the key is not a navigation key. */
export function nextSegmentIndex(key: string, current: number, count: number): number | null {
    if (count <= 0) return null;

    switch (key) {
        case 'ArrowRight':
        case 'ArrowDown':
            return (current + 1) % count;
        case 'ArrowLeft':
        case 'ArrowUp':
            return (current - 1 + count) % count;
        case 'Home':
            return 0;
        case 'End':
            return count - 1;
        default:
            return null;
    }
}

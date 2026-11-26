import { copyText, vacancyPageUrl } from '@/lib/share-link';
import { describe, expect, it, vi } from 'vitest';

describe('vacancyPageUrl() (spec 012 T009)', () => {
    it('joins the origin and the /jobs/{slug} path', () => {
        expect(vacancyPageUrl('https://it-hunt.test', 'senior-php-dev')).toBe('https://it-hunt.test/jobs/senior-php-dev');
    });

    it('ignores a trailing slash on the origin and encodes the slug', () => {
        expect(vacancyPageUrl('https://it-hunt.test/', 'a b')).toBe('https://it-hunt.test/jobs/a%20b');
    });
});

describe('copyText()', () => {
    it('writes to the async clipboard and reports success', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);

        await expect(copyText('https://x.test/jobs/a', { clipboard: { writeText } })).resolves.toBe(true);
        expect(writeText).toHaveBeenCalledWith('https://x.test/jobs/a');
    });

    it('reports failure when the clipboard rejects', async () => {
        const writeText = vi.fn().mockRejectedValue(new Error('denied'));

        await expect(copyText('x', { clipboard: { writeText } })).resolves.toBe(false);
    });

    it('reports failure when there is no clipboard', async () => {
        await expect(copyText('x', {})).resolves.toBe(false);
        await expect(copyText('x', undefined)).resolves.toBe(false);
    });
});

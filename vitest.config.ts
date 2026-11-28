import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    resolve: {
        alias: {
            '@': resolve(__dirname, 'resources/js'),
        },
    },
    test: {
        include: [
            'resources/js/lib/salary-format.test.ts',
            'resources/js/lib/use-display-salary.test.ts',
            'resources/js/lib/i18n.test.ts',
            'resources/js/lib/locale-sync.test.ts',
            'resources/js/lib/content-translation.test.ts',
            'resources/js/lib/labels.test.ts',
        ],
        environment: 'node',
    },
});

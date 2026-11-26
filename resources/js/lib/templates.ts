/** Pure helpers for the Response templates page: list order and the live candidate preview (spec 023). */

import type { TranslateFn } from '@/lib/i18n';

/** The board's heading for the Response templates page. */
export function templatesWording(t: TranslateFn) {
    return { preview: t('How the candidate sees it') };
}

export type TemplateType = 'invite' | 'request_info' | 'advance' | 'reject';

/** The order the four templates are listed in. */
export const TEMPLATE_ORDER: TemplateType[] = ['invite', 'advance', 'request_info', 'reject'];

/** A stand-in vacancy title for the preview; the real one is only known when a message is sent. */
export const SAMPLE_VACANCY = 'Senior Backend Engineer';

/** Indexes of `rows` in display order: invite, advance, request_info, reject. Unknown types go last, stable. */
export function templateOrder(rows: { type: string }[]): number[] {
    const rank = (type: string) => {
        const at = TEMPLATE_ORDER.indexOf(type as TemplateType);
        return at === -1 ? TEMPLATE_ORDER.length : at;
    };

    return rows
        .map((row, index) => ({ index, rank: rank(row.type) }))
        .sort((a, b) => a.rank - b.rank || a.index - b.index)
        .map((entry) => entry.index);
}

/** Fills `{vacancy}` and `{company}` the way a sent message does, so the preview matches what the candidate reads. */
export function fillPlaceholders(text: string, values: { vacancy: string; company: string }): string {
    return text.split('{vacancy}').join(values.vacancy).split('{company}').join(values.company);
}

/** The preview of one template: subject and body with placeholders filled, body split into paragraphs. */
export function templatePreview(
    template: { subject: string; body: string },
    values: { vacancy: string; company: string },
): { subject: string; paragraphs: string[] } {
    return {
        subject: fillPlaceholders(template.subject.trim(), values),
        paragraphs: fillPlaceholders(template.body, values)
            .split(/\n{2,}/)
            .map((part) => part.trim())
            .filter((part) => part !== ''),
    };
}

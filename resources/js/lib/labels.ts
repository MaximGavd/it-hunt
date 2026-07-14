/**
 * Tag/label formatter (design-rules §3.6, decision Q6):
 * first-letter-only capitalization via formatter — NOT CSS text-transform.
 * "remote" → "Remote", "full-time" → "Full-time", "not_suitable" → "Not suitable".
 */
export function formatTag(value: string | null | undefined): string {
    if (!value) return '';
    const label = value.replaceAll('_', ' ').trim();
    return label.charAt(0).toUpperCase() + label.slice(1);
}

import { Icon } from '@/components/icon';
import { Select, SelectContent, SelectItem } from '@/components/ui/select';
import { useT } from '@/lib/i18n';
import { LANGUAGES, languageLabel, type SettingsState } from '@/lib/settings-options';
import { cn } from '@/lib/utils';
import { router, usePage } from '@inertiajs/react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Globe } from 'lucide-react';

/**
 * Footer-style settings chip (footer-selectors spec): label + icon on a bare
 * Radix Select trigger, pointer cursor, color-only hover, theme tokens. Callers
 * add their own visibility (the footer is desktop-only; auth pages show it on
 * every width).
 */
export const settingsChipClass =
    'items-center cursor-pointer rounded-sm py-1 px-2 transition-colors duration-200 ease-in-out hover:bg-accent hover:text-accent-foreground';

/**
 * The single write path for language and currency, shared with the header
 * Settings popup: `POST /settings/popup` keeping scroll and page state (FR-400).
 */
export function selectSetting(group: 'language' | 'currency', value: string): void {
    router.post('/settings/popup', { group, value }, { preserveScroll: true, preserveState: true });
}

/**
 * Language drop-up (spec 005 FR-400/401): the options panel is the shared
 * project dropdown (`SelectContent`) opening upward, animated, with Radix
 * collision auto-flip. Used by the footer and the auth layout.
 */
export function LanguageSelect({ className }: { className?: string }) {
    const { settings } = usePage<{ settings?: SettingsState } & Record<string, unknown>>().props;
    const { t } = useT();

    return (
        <Select value={settings?.language ?? 'en'} onValueChange={(v) => selectSetting('language', v)}>
            <SelectPrimitive.Trigger className={cn(settingsChipClass, className)} aria-label={t('Language')}>
                <span className="mr-2">{languageLabel(settings?.language, t)}</span>
                <Icon iconNode={Globe} className="size-5 opacity-80" />
            </SelectPrimitive.Trigger>
            <SelectContent side="top">
                {LANGUAGES.map((l) => (
                    <SelectItem key={l.code} value={l.code}>
                        {languageLabel(l.code, t)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

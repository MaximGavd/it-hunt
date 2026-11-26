import { Icon } from '@/components/icon';
import { Select, SelectContent, SelectItem } from '@/components/ui/select';
import { useT } from '@/lib/i18n';
import { LANGUAGES, languageLabel, type SettingsState } from '@/lib/settings-options';
import { cn } from '@/lib/utils';
import { router, usePage } from '@inertiajs/react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { ChevronUp, Globe } from 'lucide-react';

/**
 * Footer-style settings chip (footer-selectors spec): label + icon on a bare
 * Radix Select trigger, pointer cursor, color-only hover, theme tokens. Callers
 * add their own visibility (the footer is desktop-only; auth pages show it on
 * every width).
 */
export const settingsChipClass =
    'items-center cursor-pointer rounded-sm py-1 px-2 transition-colors duration-200 ease-in-out hover:bg-accent hover:text-accent-foreground';

/**
 * SiteFooter board chip: 36 px high, transparent, 8 px radius, 13/500 text in #B4B4BE; the
 * hover turns the text white and the border #45454F. The icons sit left (globe or coins)
 * and right (a small up chevron, since the panel opens upward).
 */
export const boardChipClass =
    'items-center cursor-pointer gap-2 h-9 px-3 rounded-lg border border-transparent bg-transparent text-[13px] font-medium text-[#b4b4be] transition-colors duration-200 ease-in-out hover:text-white hover:border-[#45454f] focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]';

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
export function LanguageSelect({ className, board = false }: { className?: string; board?: boolean }) {
    const { settings } = usePage<{ settings?: SettingsState } & Record<string, unknown>>().props;
    const { t } = useT();

    return (
        <Select value={settings?.language ?? 'en'} onValueChange={(v) => selectSetting('language', v)}>
            <SelectPrimitive.Trigger className={cn(board ? boardChipClass : settingsChipClass, className)} aria-label={t('Language')}>
                {board ? (
                    <>
                        <Icon iconNode={Globe} className="size-[15px]" />
                        <span>{languageLabel(settings?.language, t)}</span>
                        <Icon iconNode={ChevronUp} className="size-3" strokeWidth={2.5} />
                    </>
                ) : (
                    <>
                        <span className="mr-2">{languageLabel(settings?.language, t)}</span>
                        <Icon iconNode={Globe} className="size-5 opacity-80" />
                    </>
                )}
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

import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useT } from '@/lib/i18n';
import { type SettingsState } from '@/lib/settings-options';
import { settingsHint, settingsRows } from '@/lib/shell-nav';
import { router, usePage } from '@inertiajs/react';
import { Coins, Globe, X } from 'lucide-react';
import { useState } from 'react';

/**
 * Settings popup (header-footer-spec §2.2, fitted to the SettingsPopup board in spec 024): Radix
 * dialog, fade+scale in/out (motion-popup: 200ms ease-in-out), dark overlay (--color-overlay) that
 * closes on click, Esc closes, animated Language↔Currency switch. A 440 px card with a header row
 * (title and 36 px close), a two-tab segmented control, a radio list of 56 px rows (code chip, label,
 * ring and dot) and a hint line. Reads the active values from the shared Inertia `settings` prop —
 * the same single source of truth the footer uses.
 */
interface SettingsPopupProps {
    open: boolean;
    onClose: () => void;
    /** Radix only restores focus to a Dialog.Trigger; the header opens this popup from plain buttons, so it supplies the way back. */
    onCloseAutoFocus?: (event: Event) => void;
}

type Tab = 'language' | 'currency';

export default function SettingsPopup({ open, onClose, onCloseAutoFocus }: SettingsPopupProps) {
    const { settings } = usePage<{ settings: SettingsState } & Record<string, unknown>>().props;
    const [tab, setTab] = useState<Tab>('language');
    const { t } = useT();

    const select = (group: Tab, value: string) => {
        router.post('/settings/popup', { group, value }, { preserveScroll: true, preserveState: true });
    };

    const tabClass = (active: boolean) =>
        `flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors duration-200 ease-in-out ${
            active ? 'text-foreground bg-[#262630]' : 'hover:text-foreground bg-transparent text-[#9a9aa6]'
        }`;

    const rowClass = (checked: boolean) =>
        `text-foreground flex h-14 w-full cursor-pointer items-center gap-3.5 rounded-xl border px-4 text-left text-[15px] font-medium transition-colors duration-200 ease-in-out ${
            checked ? 'border-brand bg-[rgba(251,61,70,0.08)]' : 'border-[#22222b] bg-[#0f0f14] hover:border-[#45454f]'
        }`;

    const rows = settingsRows(tab, settings, t);

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            {/* The board puts a 36 px close button in the header row, so the dialog's own corner button is hidden. */}
            <DialogContent
                className="gap-5 rounded-[20px] border-[#2a2a34] bg-[#15151c] p-6 shadow-[0_40px_100px_rgba(0,0,0,0.6)] sm:max-w-[440px] [&>button:last-child]:hidden"
                onCloseAutoFocus={onCloseAutoFocus}
            >
                <div className="flex items-center justify-between">
                    <DialogTitle className="font-display text-[22px] leading-normal font-semibold">{t('Settings')}</DialogTitle>
                    <DialogClose
                        aria-label={t('Close')}
                        className="text-text-secondary flex size-9 cursor-pointer items-center justify-center rounded-lg transition-colors duration-200 ease-in-out hover:bg-[#262630]"
                    >
                        <X className="size-[18px]" aria-hidden="true" />
                    </DialogClose>
                </div>
                <DialogDescription className="sr-only">{t('Choose your language and currency.')}</DialogDescription>

                <div
                    className="grid grid-cols-2 gap-1 rounded-[11px] border border-[#22222b] bg-[#0f0f14] p-1"
                    role="tablist"
                    aria-label={t('Settings sections')}
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'language'}
                        className={tabClass(tab === 'language')}
                        onClick={() => setTab('language')}
                    >
                        <Globe className="size-[15px]" aria-hidden="true" />
                        {t('Language')}
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'currency'}
                        className={tabClass(tab === 'currency')}
                        onClick={() => setTab('currency')}
                    >
                        <Coins className="size-[15px]" aria-hidden="true" />
                        {t('Currency')}
                    </button>
                </div>

                {/* Keyed remount animates the Language↔Currency switch (motion-popup). */}
                <div
                    key={tab}
                    className="animate-in fade-in zoom-in-95 grid gap-2 duration-200 ease-in-out"
                    role="radiogroup"
                    aria-label={tab === 'language' ? t('Language') : t('Currency')}
                >
                    {rows.map((row) => (
                        <button
                            key={row.code}
                            type="button"
                            role="radio"
                            aria-checked={row.checked}
                            className={rowClass(row.checked)}
                            onClick={() => select(tab, row.code)}
                        >
                            <span className="flex h-7 w-9 items-center justify-center rounded-md bg-[#22222b] font-mono text-xs font-semibold text-[#c9c9d1]">
                                {row.chip}
                            </span>
                            <span className="flex-1">{row.label}</span>
                            <span
                                aria-hidden
                                className={`box-border flex size-5 items-center justify-center rounded-full border-2 ${row.checked ? 'border-brand' : 'border-[#45454f]'}`}
                            >
                                <span className={`size-2.5 rounded-full ${row.checked ? 'bg-brand' : 'bg-transparent'}`} />
                            </span>
                        </button>
                    ))}
                </div>

                <p className="text-muted-foreground text-[13px] leading-normal">{settingsHint(tab, t)}</p>
            </DialogContent>
        </Dialog>
    );
}

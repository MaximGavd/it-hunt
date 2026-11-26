import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useT } from '@/lib/i18n';
import { type SettingsState } from '@/lib/settings-options';
import { settingsRows } from '@/lib/shell-nav';
import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';

/**
 * Settings popup (header-footer-spec §2.2, restyled in spec 008): Radix dialog, fade+scale
 * in/out (motion-popup: 200ms ease-in-out), dark overlay (--color-overlay) that closes on
 * click, Esc closes, animated Language↔Currency switch. Two tabs, each a radio list of rows
 * with a code chip and a checked dot. Reads the active values from the shared Inertia
 * `settings` prop — the same single source of truth the footer uses.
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
        `relative cursor-pointer px-2 pb-2 text-base font-medium transition-colors duration-200 ease-in-out ${
            active
                ? "text-foreground after:bg-brand after:absolute after:-bottom-px after:left-0 after:h-[2px] after:w-full after:content-['']"
                : 'text-muted-foreground hover:text-foreground'
        }`;

    const rowClass = (checked: boolean) =>
        `flex w-full cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-left text-sm transition-colors duration-200 ease-in-out ${
            checked ? 'border-foreground/40 bg-accent text-foreground font-medium' : 'text-foreground hover:bg-accent border-transparent'
        }`;

    const rows = settingsRows(tab, settings, t);

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
                <DialogTitle>{t('Settings')}</DialogTitle>
                <DialogDescription>{t('Choose your language and currency.')}</DialogDescription>

                <div className="flex border-b" role="tablist" aria-label={t('Setting groups')}>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'language'}
                        className={tabClass(tab === 'language')}
                        onClick={() => setTab('language')}
                    >
                        {t('Language')}
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'currency'}
                        className={tabClass(tab === 'currency')}
                        onClick={() => setTab('currency')}
                    >
                        {t('Currency')}
                    </button>
                </div>

                {/* Keyed remount animates the Language↔Currency switch (motion-popup). */}
                <div
                    key={tab}
                    className="animate-in fade-in zoom-in-95 grid gap-1 duration-200 ease-in-out"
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
                            <span className="bg-muted text-muted-foreground num inline-flex min-w-11 justify-center rounded-sm px-1.5 py-0.5 text-xs font-medium">
                                {row.chip}
                            </span>
                            <span className="flex-1">{row.label}</span>
                            <span
                                aria-hidden
                                className={`flex size-4 items-center justify-center rounded-full border ${row.checked ? 'border-brand' : 'border-border'}`}
                            >
                                {row.checked && <span className="bg-brand size-2 rounded-full" />}
                            </span>
                        </button>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}

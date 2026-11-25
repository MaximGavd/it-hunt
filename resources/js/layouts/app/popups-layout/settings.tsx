import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useT } from '@/lib/i18n';
import { CURRENCIES, LANGUAGES, currencyLabel, languageLabel, type SettingsState } from '@/lib/settings-options';
import { router, usePage } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { useState } from 'react';

/**
 * Settings popup (header-footer-spec §2.2): Dashboard design language (Radix
 * dialog), fade+scale in/out (motion-popup: 200ms ease-in-out), dark overlay
 * (--color-overlay) that closes on click, Esc closes, animated Language↔Currency
 * switch. Reads the active values from the shared Inertia `settings` prop —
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
        router.post(
            '/settings/popup',
            { group, value },
            { preserveScroll: true, preserveState: true },
        );
    };

    const tabClass = (active: boolean) =>
        `relative px-2 pb-2 text-base font-medium transition-colors duration-200 ease-in-out ${
            active
                ? "text-[var(--accent-blue)] after:absolute after:-bottom-px after:left-0 after:h-[2px] after:w-full after:bg-[var(--accent-blue)] after:content-['']"
                : 'text-muted-foreground hover:text-foreground'
        }`;

    const itemClass = (active: boolean) =>
        `flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors duration-200 ease-in-out ${
            active ? 'font-semibold text-[var(--accent-blue)]' : 'text-foreground hover:bg-accent'
        }`;

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
                <DialogTitle>{t('Settings')}</DialogTitle>
                <DialogDescription>{t('Choose your language and currency.')}</DialogDescription>

                <div className="flex border-b" role="tablist" aria-label={t('Setting groups')}>
                    <button role="tab" aria-selected={tab === 'language'} className={tabClass(tab === 'language')} onClick={() => setTab('language')}>
                        {t('Language')}
                    </button>
                    <button role="tab" aria-selected={tab === 'currency'} className={tabClass(tab === 'currency')} onClick={() => setTab('currency')}>
                        {t('Currency')}
                    </button>
                </div>

                {/* Keyed remount animates the Language↔Currency switch (motion-popup). */}
                <div key={tab} className="grid gap-1 duration-200 ease-in-out animate-in fade-in zoom-in-95" role="tabpanel">
                    {tab === 'language'
                        ? LANGUAGES.map((l) => (
                              <button key={l.code} className={itemClass(settings.language === l.code)} onClick={() => select('language', l.code)}>
                                  <span>{languageLabel(l.code, t)}</span>
                                  {settings.language === l.code && <Check className="size-4" aria-hidden />}
                              </button>
                          ))
                        : CURRENCIES.map((c) => (
                              <button key={c.code} className={itemClass(settings.currency === c.code)} onClick={() => select('currency', c.code)}>
                                  <span>
                                      ({c.symbol}) {currencyLabel(c.code, t)}
                                  </span>
                                  {settings.currency === c.code && <Check className="size-4" aria-hidden />}
                              </button>
                          ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}

import { selectSetting } from '@/components/language-select';
import SettingsCard from '@/components/settings-card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useT } from '@/lib/i18n';
import {
    CURRENCIES,
    DEFAULT_CURRENCY,
    DEFAULT_LANGUAGE,
    LANGUAGES,
    currencyDisplay,
    currencyLabel,
    languageLabel,
    type SettingsState,
} from '@/lib/settings-options';
import { LANGUAGE_CARD_ID, SETTINGS_FIELD, SETTINGS_LABEL, languageCurrencyTitle, settingsCopy } from '@/lib/settings-tabs';
import { usePage } from '@inertiajs/react';

/** The board draws the chevron at 14 px in the text colour. */
const TRIGGER = `${SETTINGS_FIELD} cursor-pointer [&>svg]:size-3.5 [&>svg]:text-foreground! [&>svg]:opacity-100`;

/** Language and currency from the shared `settings` prop; changes go through `POST /settings/popup`. */
export default function LanguageCurrencyCard() {
    const { settings } = usePage<{ settings?: SettingsState } & Record<string, unknown>>().props;
    const { t } = useT();
    const language = settings?.language ?? DEFAULT_LANGUAGE;
    const currency = settings?.currency ?? DEFAULT_CURRENCY;

    return (
        <SettingsCard id={LANGUAGE_CARD_ID} title={languageCurrencyTitle(t)} description={settingsCopy(t).languageHelp}>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
                <div className="flex flex-col gap-2">
                    <Label htmlFor="settings-language" className={SETTINGS_LABEL}>
                        {t('Language')}
                    </Label>
                    <Select value={language} onValueChange={(value) => selectSetting('language', value)}>
                        <SelectTrigger id="settings-language" className={TRIGGER}>
                            <SelectValue>{languageLabel(language, t)}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            {LANGUAGES.map((option) => (
                                <SelectItem key={option.code} value={option.code}>
                                    {languageLabel(option.code, t)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex flex-col gap-2">
                    <Label htmlFor="settings-currency" className={SETTINGS_LABEL}>
                        {t('Currency')}
                    </Label>
                    <Select value={currency} onValueChange={(value) => selectSetting('currency', value)}>
                        <SelectTrigger id="settings-currency" className={TRIGGER}>
                            <SelectValue>{currencyDisplay(currency)}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            {CURRENCIES.map((option) => (
                                <SelectItem key={option.code} value={option.code}>
                                    {currencyDisplay(option.code)} · {currencyLabel(option.code, t)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </SettingsCard>
    );
}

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
import { LANGUAGE_CARD_ID, languageCurrencyTitle } from '@/lib/settings-tabs';
import { usePage } from '@inertiajs/react';

/** Language and currency from the shared `settings` prop; changes go through `POST /settings/popup`. */
export default function LanguageCurrencyCard() {
    const { settings } = usePage<{ settings?: SettingsState } & Record<string, unknown>>().props;
    const { t } = useT();

    return (
        <SettingsCard id={LANGUAGE_CARD_ID} title={languageCurrencyTitle(t)}>
            <div className="space-y-6">
                <div className="grid gap-2">
                    <Label htmlFor="settings-language">{t('Language')}</Label>
                    <Select value={settings?.language ?? DEFAULT_LANGUAGE} onValueChange={(value) => selectSetting('language', value)}>
                        <SelectTrigger id="settings-language">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {LANGUAGES.map((language) => (
                                <SelectItem key={language.code} value={language.code}>
                                    {languageLabel(language.code, t)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="settings-currency">{t('Currency')}</Label>
                    <Select value={settings?.currency ?? DEFAULT_CURRENCY} onValueChange={(value) => selectSetting('currency', value)}>
                        <SelectTrigger id="settings-currency">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {CURRENCIES.map((currency) => (
                                <SelectItem key={currency.code} value={currency.code}>
                                    {currencyDisplay(currency.code)} · {currencyLabel(currency.code, t)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </SettingsCard>
    );
}

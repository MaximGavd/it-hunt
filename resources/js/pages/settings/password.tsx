import InputError from '@/components/input-error';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';
import { SETTINGS_BUTTON_GHOST, SETTINGS_FIELD, SETTINGS_LABEL, settingsCopy } from '@/lib/settings-tabs';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler, useRef } from 'react';

import SettingsCard from '@/components/settings-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Password() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);
    const { t } = useT();

    const { data, setData, errors, put, reset, processing, recentlySuccessful, clearErrors } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    useResetErrorsOnLocaleChange({ clearErrors });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('Dashboard'), href: '/dashboard' },
        { title: t('Settings'), href: '/settings/profile' },
    ];

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('Password settings')} />

            <SettingsLayout>
                <SettingsCard title={t('Update password')} description={settingsCopy(t).passwordHelp}>
                    <form onSubmit={updatePassword} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="current_password" className={SETTINGS_LABEL}>
                                {t('Current password')}
                            </Label>
                            <Input
                                id="current_password"
                                ref={currentPasswordInput}
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                type="password"
                                className={SETTINGS_FIELD}
                                autoComplete="current-password"
                                placeholder={t('Current password')}
                            />
                            <InputError message={errors.current_password} />
                        </div>

                        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="password" className={SETTINGS_LABEL}>
                                    {t('New password')}
                                </Label>
                                <Input
                                    id="password"
                                    ref={passwordInput}
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    type="password"
                                    className={SETTINGS_FIELD}
                                    autoComplete="new-password"
                                    placeholder={t('New password')}
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex flex-col gap-2">
                                <Label htmlFor="password_confirmation" className={SETTINGS_LABEL}>
                                    {t('Confirm password')}
                                </Label>
                                <Input
                                    id="password_confirmation"
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    type="password"
                                    className={SETTINGS_FIELD}
                                    autoComplete="new-password"
                                    placeholder={t('Confirm password')}
                                />
                                <InputError message={errors.password_confirmation} />
                            </div>
                        </div>

                        <div className="flex items-center gap-3.5">
                            <Button type="submit" variant="outline" className={SETTINGS_BUTTON_GHOST} disabled={processing}>
                                {t('Save password')}
                            </Button>

                            <Transition
                                show={recentlySuccessful}
                                enter="transition ease-in-out"
                                enterFrom="opacity-0"
                                leave="transition ease-in-out"
                                leaveTo="opacity-0"
                            >
                                <p className="text-success text-sm">{t('Saved')}</p>
                            </Transition>
                        </div>
                    </form>
                </SettingsCard>
            </SettingsLayout>
        </AppLayout>
    );
}

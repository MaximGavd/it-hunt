import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthSplitLayout from '@/layouts/auth/auth-split-layout';
import { useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';

type LoginForm = {
    email: string;
    password: string;
    remember: boolean;
};

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const { t } = useT();
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm<Required<LoginForm>>({
        email: '',
        password: '',
        remember: false,
    });

    useResetErrorsOnLocaleChange({ clearErrors });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <AuthSplitLayout title={t('Log in to your account')} description={t('Enter your email and password below to log in')}>
            <Head title={t('Log in')} />

            {status && (
                <div
                    role="status"
                    className="rounded-md border border-green-600/30 bg-green-600/10 px-3 py-2 text-center text-sm font-medium text-green-700 dark:text-green-400"
                >
                    {status}
                </div>
            )}

            <form className="flex flex-col gap-6" onSubmit={submit}>
                <div className="grid gap-6">
                    <div className="grid gap-2">
                        <Label htmlFor="email">{t('Email address')}</Label>
                        <Input
                            id="email"
                            type="email"
                            required
                            autoFocus
                            tabIndex={1}
                            autoComplete="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="email@example.com"
                        />
                        <InputError message={errors.email} />
                    </div>

                    <div className="grid gap-2">
                        <div className="flex items-center">
                            <Label htmlFor="password">{t('Password')}</Label>
                            {canResetPassword && (
                                <TextLink href={route('password.request')} className="ml-auto text-sm" tabIndex={5}>
                                    {t('Forgot password?')}
                                </TextLink>
                            )}
                        </div>
                        <div className="relative">
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                tabIndex={2}
                                autoComplete="current-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder={t('Password')}
                                className="pr-10"
                            />
                            <button
                                type="button"
                                tabIndex={2}
                                onClick={() => setShowPassword((shown) => !shown)}
                                // Interim label: reuses the existing "Password" key because the shared catalogue is at its
                                // NFR-400 budget (see hunt/decisions.md); "Show password" / "Hide password" are the intended keys.
                                aria-label={t('Password')}
                                aria-pressed={showPassword}
                                aria-controls="password"
                                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-r-md transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]"
                            >
                                {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                            </button>
                        </div>
                        <InputError message={errors.password} />
                    </div>

                    <div className="flex items-center gap-3">
                        <Checkbox
                            id="remember"
                            name="remember"
                            checked={data.remember}
                            onCheckedChange={(checked) => setData('remember', checked === true)}
                            tabIndex={3}
                        />
                        <Label htmlFor="remember" className="cursor-pointer">
                            {t('Remember me')}
                        </Label>
                    </div>

                    <Button
                        type="submit"
                        variant="cta"
                        className="mt-4 h-auto min-h-9 w-full py-2 whitespace-normal"
                        tabIndex={4}
                        disabled={processing}
                    >
                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                        {t('Log in')}
                    </Button>
                </div>

                <div className="text-muted-foreground text-center text-sm">
                    {t("Don't have an account?")}{' '}
                    <TextLink href={route('register')} tabIndex={5}>
                        {t('Sign up')}
                    </TextLink>
                </div>
            </form>
        </AuthSplitLayout>
    );
}

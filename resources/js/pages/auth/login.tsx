import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import InputError from '@/components/input-error';
import LoginBrand from '@/components/login-brand';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthSplitLayout from '@/layouts/auth/auth-split-layout';
import { loginCopy } from '@/lib/auth-content';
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

/** Board `Login.dc.html`: 52 px fields (radius 11), 20 px checkbox, 56 px cta, blue links without underline. */
const FIELD =
    'h-[52px] rounded-[11px] border-[#262630] bg-card px-4 text-base shadow-none hover:border-[#3a3a46] md:text-base focus-visible:border-[#262630] focus-visible:ring-2 focus-visible:ring-accent-blue';
const FIELD_LABEL = 'text-sm font-medium text-[#c9c9d1]';
const BLUE_LINK = 'text-accent-blue-text no-underline duration-200 ease-in-out hover:text-[#b9d1ff]';

export default function Login({ status, canResetPassword }: LoginProps) {
    const { t } = useT();
    const copy = loginCopy(t);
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
        <AuthSplitLayout title={copy.title} description={copy.description} brand={<LoginBrand />} dashedRing>
            <Head title={t('Log in')} />

            {status && (
                <div
                    role="status"
                    className="rounded-md border border-green-600/30 bg-green-600/10 px-3 py-2 text-center text-sm font-medium text-green-700 dark:text-green-400"
                >
                    {status}
                </div>
            )}

            <form className="flex flex-col gap-7" onSubmit={submit}>
                <div className="flex flex-col gap-[18px]">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="email" className={FIELD_LABEL}>
                            {t('Email address')}
                        </Label>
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
                            className={FIELD}
                        />
                        <InputError message={errors.email} />
                    </div>

                    <div className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between">
                            <Label htmlFor="password" className={FIELD_LABEL}>
                                {t('Password')}
                            </Label>
                            {canResetPassword && (
                                <TextLink href={route('password.request')} className={`text-sm ${BLUE_LINK}`} tabIndex={5}>
                                    {t('Forgot password?')}
                                </TextLink>
                            )}
                        </div>
                        <div className="has-[input:focus-visible]:ring-accent-blue bg-card flex h-[52px] items-center gap-2 rounded-[11px] border border-[#262630] pr-1.5 pl-4 transition-[border-color] duration-200 ease-in-out hover:border-[#3a3a46] has-[input:focus-visible]:ring-2">
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                tabIndex={2}
                                autoComplete="current-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder={t('Password')}
                                className="h-full min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 text-base shadow-none focus-visible:ring-0 md:text-base"
                            />
                            <button
                                type="button"
                                tabIndex={2}
                                onClick={() => setShowPassword((shown) => !shown)}
                                aria-label={showPassword ? t('Hide password') : t('Show password')}
                                aria-controls="password"
                                className="text-muted-foreground focus-visible:ring-accent-blue flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent transition-colors duration-200 ease-in-out outline-none hover:border-[#45454f] hover:bg-[#1c1c25] focus-visible:ring-2"
                            >
                                {showPassword ? (
                                    <EyeOff className="size-[18px]" aria-hidden="true" />
                                ) : (
                                    <Eye className="size-[18px]" aria-hidden="true" />
                                )}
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
                            className="bg-card size-5 rounded-[6px] border-[#262630] shadow-none data-[state=checked]:border-[var(--brand-red)] data-[state=checked]:bg-[var(--brand-red)] data-[state=checked]:text-white [&_svg]:size-3 [&_svg]:stroke-[3.5]"
                        />
                        <Label htmlFor="remember" className="cursor-pointer text-[15px] leading-normal font-normal text-[#c9c9d1]">
                            {t('Remember me')}
                        </Label>
                    </div>
                </div>

                <div className="flex flex-col gap-3.5">
                    <Button type="submit" variant="cta" size="xl" className="w-full" tabIndex={4} disabled={processing}>
                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                        {t('Log in')}
                    </Button>
                    <p className="text-muted-foreground text-center text-[15px]">
                        {copy.noAccount}{' '}
                        <TextLink href={route('register')} className={`font-semibold ${BLUE_LINK}`} tabIndex={5}>
                            {copy.signUp}
                        </TextLink>
                    </p>
                </div>
            </form>
        </AuthSplitLayout>
    );
}

import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import RegisterBrand from '@/components/register-brand';
import RegisterEmployerBrand from '@/components/register-employer-brand';
import RegisterRoleChoiceControl from '@/components/register-role-choice';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthSplitLayout from '@/layouts/auth/auth-split-layout';
import { DEFAULT_REGISTER_ROLE, type RegisterRole, registerCopy } from '@/lib/auth-content';
import { AUTH_BLUE_LINK, AUTH_FIELD, AUTH_FIELD_LABEL } from '@/lib/auth-styles';
import { useResetErrorsOnLocaleChange, useT } from '@/lib/i18n';

type RegisterForm = {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    role: RegisterRole;
};

/** Board `Register.dc.html`: 52 px fields (radius 11), 16 px field gap, 56 px cta, blue links without underline. */
export default function Register() {
    const { t } = useT();
    const copy = registerCopy(t);
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm<Required<RegisterForm>>({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        role: DEFAULT_REGISTER_ROLE,
    });

    useResetErrorsOnLocaleChange({ clearErrors });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthSplitLayout
            title={copy.title}
            description={copy.description}
            brand={data.role === 'employer' ? <RegisterEmployerBrand /> : <RegisterBrand />}
            tight
        >
            <Head title={t('Register')} />
            <form className="flex flex-col gap-[26px]" onSubmit={submit}>
                <div className="flex flex-col gap-2">
                    <RegisterRoleChoiceControl
                        legend={copy.iAm}
                        roles={copy.roles}
                        value={data.role}
                        onChange={(role) => setData('role', role)}
                        disabled={processing}
                    />
                    <InputError message={errors.role} />
                </div>

                <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="name" className={AUTH_FIELD_LABEL}>
                            {t('Name')}
                        </Label>
                        <Input
                            id="name"
                            type="text"
                            required
                            autoFocus
                            autoComplete="name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            disabled={processing}
                            placeholder={t('Full name')}
                            className={AUTH_FIELD}
                        />
                        <InputError message={errors.name} />
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="email" className={AUTH_FIELD_LABEL}>
                            {t('Email address')}
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            required
                            autoComplete="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            disabled={processing}
                            placeholder="email@example.com"
                            className={AUTH_FIELD}
                        />
                        <InputError message={errors.email} />
                    </div>

                    <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
                        <div className="flex flex-col content-start gap-2">
                            <Label htmlFor="password" className={AUTH_FIELD_LABEL}>
                                {t('Password')}
                            </Label>
                            <Input
                                id="password"
                                type="password"
                                required
                                autoComplete="new-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                disabled={processing}
                                placeholder={t('Password')}
                                className={AUTH_FIELD}
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="flex flex-col content-start gap-2">
                            <Label htmlFor="password_confirmation" className={AUTH_FIELD_LABEL}>
                                {t('Confirm password')}
                            </Label>
                            <Input
                                id="password_confirmation"
                                type="password"
                                required
                                autoComplete="new-password"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                disabled={processing}
                                placeholder={t('Confirm password')}
                                className={AUTH_FIELD}
                            />
                            <InputError message={errors.password_confirmation} />
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-3.5">
                    <Button type="submit" variant="cta" size="xl" className="w-full" disabled={processing}>
                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                        {t('Create account')}
                    </Button>
                    <p className="text-muted-foreground text-center text-[15px]">
                        {copy.hasAccount}{' '}
                        <TextLink href={route('login')} className={`font-semibold ${AUTH_BLUE_LINK}`}>
                            {copy.logIn}
                        </TextLink>
                    </p>
                </div>
            </form>
        </AuthSplitLayout>
    );
}

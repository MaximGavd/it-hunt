import AppLogoIcon from '@/components/app-logo-icon';
import { LanguageSelect } from '@/components/language-select';
import { useDocumentLocale } from '@/lib/i18n';
import { Link } from '@inertiajs/react';
import { type PropsWithChildren } from 'react';

interface AuthLayoutProps {
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: PropsWithChildren<AuthLayoutProps>) {
    useDocumentLocale();

    return (
        <div className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
            <div className="w-full max-w-sm">
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col items-center gap-4">
                        <Link href={route('home')} className="flex flex-col items-center gap-2 font-medium">
                            <div className="mb-1 flex items-center justify-center">
                                {/* design-rules §3.3: same size as the header logo — never smaller */}
                                <AppLogoIcon className="h-[45px] w-[190px]" />
                            </div>
                            <span className="sr-only">{title}</span>
                        </Link>

                        <div className="space-y-2 text-center">
                            <h1 className="text-xl font-medium">{title}</h1>
                            <p className="text-muted-foreground text-center text-sm">{description}</p>
                        </div>
                    </div>
                    {children}
                    {/* Auth pages have no header popup or footer, so the language
                        drop-up is shown here on every width (spec 005 FR-401). */}
                    <div className="flex justify-center">
                        <LanguageSelect className="text-muted-foreground flex text-sm" />
                    </div>
                </div>
            </div>
        </div>
    );
}

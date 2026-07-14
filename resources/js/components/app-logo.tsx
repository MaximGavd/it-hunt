import AppLogoIcon from './app-logo-icon';

export default function AppLogo() {
    return (
        <div className="flex items-center">
            <AppLogoIcon className="h-6 w-auto" />
            <span className="sr-only">IT-Hunt</span>
        </div>
    );
}

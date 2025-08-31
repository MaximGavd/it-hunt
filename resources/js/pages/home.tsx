import AppHeaderLayout from '../layouts/app/app-header-layout';
import { AppFooter } from '../components/app-footer';
import AppHomeContent from '../layouts/app/app-home-content';

export default function Home() {
    return (
        <> 
            <AppHeaderLayout />
            <AppHomeContent />
            <AppFooter />
        </>
    )
}
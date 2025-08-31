import AppHeaderLayout from '../layouts/app/app-header-layout';
import { AppFooter } from '../components/app-footer';
import AppSearchContent from '@/layouts/app/app-search-content';

export default function Home() {
    return (
        <>
            <AppHeaderLayout />
            <AppSearchContent />
            <AppFooter />
        </>
    )
}

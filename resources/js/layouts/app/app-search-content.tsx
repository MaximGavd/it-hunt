import { usePage } from '@inertiajs/react';
import SearchFound from '@/layouts/app/search-layouts/search-found';

export default function AppSearchContent() {

    const {services , filter} = usePage().props;
    return (
        <main className="min-h-[90vh] max-w-7xl pt-10 mx-auto">
            <div className="flex">
                {services?.length > 0 ? (
                    services?.map(item => {
                        return <SearchFound key={item.id} {...item} />;
                    })
                ) : "No posts found"}
            </div>
        </main>
    )
}

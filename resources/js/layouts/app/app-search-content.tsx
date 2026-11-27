import SearchFound from '@/layouts/app/search-layouts/search-found';
import { usePage } from '@inertiajs/react';

export default function AppSearchContent() {
    const { services, companies } = usePage().props; // поправил: лучше companies (множественное)

    return (
        <main className="mx-auto min-h-[90vh] max-w-7xl pt-10">
            <div className="flex flex-col gap-8">
                {companies?.length > 0 &&
                    companies.map((company) => (
                        <div key={company.id} className="rounded-lg border p-4 shadow-md">
                            {company.services?.length > 0 && (
                                <div className="grid gap-4">
                                    {company.services.map((service) => (
                                        <SearchFound key={service.id} {...service} company={company} />
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}

                {services?.length > 0 && (
                    <div className="grid gap-4">
                        {services.map((item) => (
                            <SearchFound key={item.id} {...item} />
                        ))}
                    </div>
                )}

                {!services?.length && !companies?.length && <p className="text-center text-gray-500">Nothing found :(</p>}
            </div>
        </main>
    );
}

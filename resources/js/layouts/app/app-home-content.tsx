import { Icon } from '@/components/icon';
import { Search } from 'lucide-react';
import { usePage , router } from '@inertiajs/react';
import {  useState } from 'react';

export default function AppHomeContent() {

    const { services , filters } = usePage().props;
    const [search , setSearch] = useState(filters?.search || null);
    const onSubmitForm = (e) => {
        e.preventDefault();
        router.get('/jobs' , { q: search } , {
            replace: true,
            preserveState: true
        })
    }
    return (
        <main className="min-h-[90vh] max-w-7xl pt-24 mx-auto">
            <div className="flex items-center justify-center">
                <div className="rounded-4xl bg-dark-blue w-full text-center py-14">
                    <h1 className="text-6xl leading-20 font-semibold">finding the <span className="text-7xl text-light-blue font-black font-hand italic">right company</span> <br /> is easier than ever.</h1>
                    <form className="relative mt-16 w-1/2 mx-auto" id="search-form" onSubmit={onSubmitForm} >
                        <input
                            type="text"
                            placeholder="Search for any services..."
                            onChange={(e) => setSearch(e.target.value)}
                            className="placeholder:text-[#C2C2C2] placeholder:text-base outline-0 bg-white rounded-xl p-4 text-dark-blue font-medium w-full"
                        />
                        <button type="submit" aria-label="Search" className="absolute bg-dark-blue right-0 top-1/2 -translate-1/2 p-2 rounded-sm cursor-pointer transition-colors duration-200 ease-in-out hover:bg-dark-blue/80"><Icon iconNode={Search} className="size-5 opacity-80" /></button>
                    </form>
                </div>
            </div>

            {/* Become sponsor button */}
            <div className="text-center mt-20">
                <div>Support us</div>
                <button>Become a sponsor / hero</button>
            </div>
        </main>
    )
}

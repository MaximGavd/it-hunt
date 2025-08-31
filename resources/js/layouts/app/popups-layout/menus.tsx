import React, { useState } from 'react';
import SettingsMenu from '@/layouts/app/popups-layout/single-menu';
import { router, usePage } from '@inertiajs/react';

export default function Menus ({ menus }) {
    const { settings } = usePage().props;

    const [active, setActive] = useState(menus[0]);
    const [chosen , setChosen] = useState([
        {
            id: 0,
            active: settings.language,
        },
        {
            id: 1,
            active: settings.currency,
        }
    ]);

    console.log(chosen , settings);
    // TODO: Problem with currency and language , they are displaying the same ID
    const handleSelect = (group: string, title: string, type: string,  id: number) => {
        router.post('/settings/popup' , {
            group,
            title,
        }, {
            preserveScroll: true,
            preserveState: true,
        })
        setChosen(prev =>
            prev.map(item => {
                return item.id === active.id
                    ? { ...item, active: type }
                    : item
            }

            )
        );
    }

    const selected = chosen.find((item) => item.id === active.id && item.type === active.type);
    console.log(selected , 'selected');
    return (
        <>
            <div className="flex border-b-1 pt-6">
                {menus.map((item) => {
                    return <SettingsMenu
                        key={item.title + '_' + item.id}
                        item={item}
                        active={active.id === item.id}
                        setActiveMenu={() => setActive(item)} />
                })}
            </div>
            <ul className="mt-5">
            {menus[active.id]?.dropDown.map(item => {
                    // return <li onClick={() => handleSelect(menus[active.id].title.toLowerCase() , item.type , item.id)} className={`${selected.active === item.id ? "text-dark-blue font-bold" : "text-gray-blue"} cursor-pointer mb-2`}>{item.title}</li>
                    return <li onClick={() => handleSelect(menus[active.id].title.toLowerCase() , item.title, item.type, item.id)} className={`${selected.active == item.type ? "text-dark-blue font-bold" : "text-gray-blue"} cursor-pointer mb-2`}>{item.title}</li>
            })}
            </ul>
        </>
    )
};

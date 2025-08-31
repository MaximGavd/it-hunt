import { useState } from 'react';
import SettingsMenu from '@/layouts/app/popups-layout/single-menu';
import Menus from '@/layouts/app/popups-layout/menus';

export default function SettingsPopup({isOpen}: boolean) {

    const menus = [
        {
            id: 0,
            title: 'Language',
            dropDown: [
                {
                    id: 0,
                    title: 'English',
                    type: 'en_US'
                },
                {
                    id: 1,
                    title: 'Russian',
                    type: 'ru_RU'
                },
                {
                    id: 2,
                    title: 'Romanian',
                    type: 'ro_RO'
                },
            ]
        },
        {
            id: 1,
            title: 'Currency',
            dropDown: [
                {
                    id: 0,
                    title: '(€) Euro',
                    type: 'euro'
                },
                {
                    id: 1,
                    title: '($) US Dollar',
                    type: 'usd'
                },
                {
                    id: 2,
                    title: '(MDL) Moldavian lei',
                    type: 'mdl'
                },
            ]
        },
    ]

    return (
        <div className={`${isOpen ? '' : 'hidden'} w-1/3 bg-white rounded-sm pb-16 pt-6 px-6 absolute top-1/2 left-1/2 -translate-1/2 z-20`}>
            <div className="text-xl font-semibold text-black">Select your settings:</div>
            <Menus menus={menus} />
        </div>
    )
}

export default function SettingsMenu({ item , setActiveMenu , active }) {
    const pseudoElement = "after:content-[''] after:w-full after:h-[2px] after:bg-blue-800 after:absolute after:-bottom-px after:left-0";
    const activeMenu = `pb-2 text-blue-800 font-bold relative ${pseudoElement}`;

    return (
        <div
            onClick={setActiveMenu}
            className={`mr-2 cursor-pointer px-2 pb-2 text-lg ${ active ? activeMenu : 'text-gray-800' }`}
        >
            {item.title}
        </div>
    );
}

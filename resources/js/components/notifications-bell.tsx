import { notificationsBell } from '@/lib/dashboard';
import { useT } from '@/lib/i18n';
import { Link } from '@inertiajs/react';

/** Bell button of the dashboard top bar (Dashboard.dc.html): links to the applications page, dot only with a message. */
export default function NotificationsBell({ messageCount }: { messageCount: number }) {
    const { t } = useT();
    const bell = notificationsBell(messageCount, t);

    return (
        <Link
            href="/applications"
            aria-label={bell.label}
            className="relative ml-auto flex size-10 items-center justify-center rounded-[9px] border border-[#23232c] bg-transparent text-[#c9c9d1] transition-[background-color,border-color] duration-200 ease-in-out hover:border-[#45454f] hover:bg-[#1c1c25]"
        >
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
            >
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9 M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
            {bell.showDot && <span aria-hidden className="absolute top-2 right-[9px] size-[7px] rounded-full bg-[#fb3d46]" />}
        </Link>
    );
}

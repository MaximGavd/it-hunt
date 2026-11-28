import { type RegisterRole, type RegisterRoleChoice } from '@/lib/auth-content';
import { cn } from '@/lib/utils';

interface RegisterRoleChoiceProps {
    legend: string;
    roles: RegisterRoleChoice[];
    value: RegisterRole;
    onChange: (role: RegisterRole) => void;
    disabled?: boolean;
}

/** Icon paths copied from the board: a magnifier for "Looking for a job", a briefcase for "Hiring". */
const ICON_PATH: Record<RegisterRole, string> = {
    candidate: 'M11 4a7 7 0 1 1 0 14a7 7 0 0 1 0-14z M21 21l-4.35-4.35',
    employer: 'M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2 M3 13h18',
};

/**
 * The board's "I am" control (`Register.dc.html`): two toggle buttons in a two-column grid, 10 px gap,
 * 16 px padding, 12 px radius. Selected: red 8% fill, red 1 px border, red icon. Unselected: `#131319`
 * fill, `#262630` border, grey icon.
 */
export default function RegisterRoleChoiceControl({ legend, roles, value, onChange, disabled = false }: RegisterRoleChoiceProps) {
    return (
        <fieldset data-slot="register-role-choice" className="m-0 grid min-w-0 grid-cols-2 gap-2.5 border-0 p-0">
            <legend className="mb-2.5 p-0 text-sm font-medium text-[#c9c9d1]">{legend}</legend>
            {roles.map((role) => {
                const selected = role.value === value;

                return (
                    <button
                        key={role.value}
                        type="button"
                        aria-pressed={selected}
                        disabled={disabled}
                        data-role={role.value}
                        onClick={() => onChange(role.value)}
                        className={cn(
                            'focus-visible:ring-accent-blue flex flex-col gap-2 rounded-xl border p-4 text-left text-[#f4f4f6] outline-none',
                            'cursor-pointer transition-[border-color,background-color] duration-200 ease-in-out focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0f]',
                            selected ? 'border-[#fb3d46] bg-[rgba(251,61,70,0.08)]' : 'border-[#262630] bg-[#131319] hover:border-[#4a4a57]',
                        )}
                    >
                        <svg
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke={selected ? '#FB3D46' : '#9A9AA6'}
                            strokeWidth="2"
                            strokeLinecap="round"
                            aria-hidden="true"
                        >
                            <path d={ICON_PATH[role.value]} />
                        </svg>
                        <span className="text-[15px] font-semibold">{role.title}</span>
                        <span className="text-[13px] text-[#9a9aa6]">{role.hint}</span>
                    </button>
                );
            })}
        </fieldset>
    );
}

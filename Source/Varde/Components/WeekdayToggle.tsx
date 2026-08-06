import strings from 'Strings';

import { cn } from './cn';
import { pressable, transitionFast } from './styles';

/**
 * The weekday bit flags, mirroring `Varde.Chores.Weekdays`.
 *
 * A chore's schedule is a seven-bit day mask, not a recurrence rule, which is
 * why this control is seven toggles and three shortcuts rather than a calendar.
 * Keep these values in step with the C# enum — they are wire format.
 */
export const Weekdays = {
    none: 0,
    monday: 1,
    tuesday: 2,
    wednesday: 4,
    thursday: 8,
    friday: 16,
    saturday: 32,
    sunday: 64,
} as const;

/** Every day Monday–Friday. */
export const schoolDays =
    Weekdays.monday | Weekdays.tuesday | Weekdays.wednesday | Weekdays.thursday | Weekdays.friday;

/** Saturday and Sunday. */
export const weekend = Weekdays.saturday | Weekdays.sunday;

/** All seven days. */
export const everyDay = schoolDays | weekend;

/**
 * The days, in the order they are drawn.
 *
 * Only the flag and the strings key are fixed here; the letters and names themselves come from the
 * locale tree on read. They have to: the week reads M T W T F S S in English and M T O T F L S in
 * Bokmål, so a hardcoded initial is wrong on Wednesday and Saturday in one of the two languages, and
 * abbreviating by slicing a translated full name is the same bug with extra steps.
 */
const dayKeys = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
] as const;

const dayFlags: Record<(typeof dayKeys)[number], number> = {
    monday: Weekdays.monday,
    tuesday: Weekdays.tuesday,
    wednesday: Weekdays.wednesday,
    thursday: Weekdays.thursday,
    friday: Weekdays.friday,
    saturday: Weekdays.saturday,
    sunday: Weekdays.sunday,
};

/** Human-readable summary of a day mask — used on chore cards and the catalogue. */
export const describeSchedule = (mask: number): string => {
    const days = strings.common.weekdays;
    if (mask === everyDay) return days.shortcuts.everyDay;
    if (mask === schoolDays) return days.shortcuts.schoolDays;
    if (mask === weekend) return days.shortcuts.weekend;

    const selected = dayKeys.filter(key => (mask & dayFlags[key]) !== 0);
    if (selected.length === 0) return days.never;
    return selected.map(key => days[key].abbreviation).join(', ');
};

/** Props for {@link WeekdayToggle}. */
export interface WeekdayToggleProps {
    /** The current day mask. */
    value: number;
    /** Called with the new day mask. */
    onChange: (value: number) => void;
    /** Disable the whole control. */
    disabled?: boolean;
    /** Error state — the backend rejects an empty schedule. */
    invalid?: boolean;
    /** Hide the Every day / School days / Weekend shortcuts. */
    hideShortcuts?: boolean;
    /** Accessible name for the group. Defaults to `strings.common.weekdays.groupLabel`. */
    ariaLabel?: string;
    className?: string;
}

/**
 * The weekday picker on the chore definition form.
 *
 * Seven independent toggles with three one-tap shortcuts above them. The
 * shortcuts exist because "every day", "school days" and "weekend" cover
 * essentially every chore a household actually runs, so the common case is one
 * tap and the general case is still available underneath.
 */
export const WeekdayToggle = ({
    value,
    onChange,
    disabled = false,
    invalid = false,
    hideShortcuts = false,
    ariaLabel,
    className,
}: WeekdayToggleProps) => {
    const toggle = (flag: number) => onChange((value & flag) !== 0 ? value & ~flag : value | flag);

    // Read inside the render, not at module scope: `strings` resolves against whichever language is
    // active at the moment it is touched, so a value captured in a module constant would be frozen
    // in whatever language the bundle happened to boot in.
    const days = strings.common.weekdays;
    const shortcuts = [
        { key: 'everyDay', label: days.shortcuts.everyDay, value: everyDay },
        { key: 'schoolDays', label: days.shortcuts.schoolDays, value: schoolDays },
        { key: 'weekend', label: days.shortcuts.weekend, value: weekend },
    ];

    return (
        <div className={cn('flex flex-col gap-3', className)}>
            {!hideShortcuts && (
                <div className='flex flex-wrap gap-2'>
                    {shortcuts.map(shortcut => {
                        const active = value === shortcut.value;
                        return (
                            <button
                                key={shortcut.key}
                                type='button'
                                aria-pressed={active}
                                disabled={disabled}
                                onClick={() => onChange(shortcut.value)}
                                className={cn(
                                    'inline-flex min-h-tap items-center rounded-home-pill border-2 px-4 text-home-body-s font-semibold',
                                    transitionFast,
                                    pressable,
                                    'home-focus-ring disabled:opacity-50 disabled:cursor-not-allowed',
                                    active
                                        ? 'border-home-primary-500 bg-home-primary-50 text-home-primary-700'
                                        : 'border-home-border-default bg-home-surface text-home-text-secondary hover:bg-home-subtle'
                                )}
                            >
                                {shortcut.label}
                            </button>
                        );
                    })}
                </div>
            )}

            <div
                role='group'
                aria-label={ariaLabel ?? days.groupLabel}
                aria-invalid={invalid || undefined}
                className='flex flex-wrap gap-2'
            >
                {dayKeys.map(key => {
                    const flag = dayFlags[key];
                    const active = (value & flag) !== 0;
                    return (
                        <button
                            key={key}
                            type='button'
                            role='switch'
                            aria-checked={active}
                            aria-label={days[key].full}
                            disabled={disabled}
                            onClick={() => toggle(flag)}
                            className={cn(
                                'inline-flex size-tap-child items-center justify-center rounded-home-md border-2 text-home-body-l font-bold',
                                transitionFast,
                                pressable,
                                'home-focus-ring disabled:opacity-50 disabled:cursor-not-allowed',
                                active
                                    ? 'border-home-primary-500 bg-home-primary-500 text-home-primary-on'
                                    : 'border-home-border-default bg-home-surface text-home-text-secondary hover:bg-home-subtle',
                                invalid && !active && 'border-home-overdue-border'
                            )}
                        >
                            <span aria-hidden='true'>{days[key].initial}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

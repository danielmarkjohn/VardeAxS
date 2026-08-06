import { cn } from './cn';
import { pressable, transitionFast } from './styles';

/**
 * The weekday bit flags, mirroring `Home.Chores.Weekdays`.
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

interface DayDefinition {
    flag: number;
    /** One or two letters — all that fits in a square toggle. */
    short: string;
    /** The full name, used as the accessible label. */
    full: string;
}

const days: DayDefinition[] = [
    { flag: Weekdays.monday, short: 'M', full: 'Monday' },
    { flag: Weekdays.tuesday, short: 'T', full: 'Tuesday' },
    { flag: Weekdays.wednesday, short: 'W', full: 'Wednesday' },
    { flag: Weekdays.thursday, short: 'T', full: 'Thursday' },
    { flag: Weekdays.friday, short: 'F', full: 'Friday' },
    { flag: Weekdays.saturday, short: 'S', full: 'Saturday' },
    { flag: Weekdays.sunday, short: 'S', full: 'Sunday' },
];

const shortcuts: { label: string; value: number }[] = [
    { label: 'Every day', value: everyDay },
    { label: 'School days', value: schoolDays },
    { label: 'Weekend', value: weekend },
];

/** Human-readable summary of a day mask — used on chore cards and the catalogue. */
export const describeSchedule = (mask: number): string => {
    if (mask === everyDay) return 'Every day';
    if (mask === schoolDays) return 'School days';
    if (mask === weekend) return 'Weekend';
    const selected = days.filter(day => (mask & day.flag) !== 0);
    if (selected.length === 0) return 'Never';
    return selected.map(day => day.full.slice(0, 3)).join(', ');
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
    /** Accessible name for the group. */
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
    ariaLabel = 'Days this chore is expected on',
    className,
}: WeekdayToggleProps) => {
    const toggle = (flag: number) => onChange((value & flag) !== 0 ? value & ~flag : value | flag);

    return (
        <div className={cn('flex flex-col gap-3', className)}>
            {!hideShortcuts && (
                <div className='flex flex-wrap gap-2'>
                    {shortcuts.map(shortcut => {
                        const active = value === shortcut.value;
                        return (
                            <button
                                key={shortcut.label}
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
                aria-label={ariaLabel}
                aria-invalid={invalid || undefined}
                className='flex flex-wrap gap-2'
            >
                {days.map(day => {
                    const active = (value & day.flag) !== 0;
                    return (
                        <button
                            key={day.full}
                            type='button'
                            role='switch'
                            aria-checked={active}
                            aria-label={day.full}
                            disabled={disabled}
                            onClick={() => toggle(day.flag)}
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
                            <span aria-hidden='true'>{day.short}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

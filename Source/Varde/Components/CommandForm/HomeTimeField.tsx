import { asCommandFormField, type WrappedFieldProps } from '@cratis/arc.react/commands';
import type { ChangeEvent } from 'react';

import { TextInput, type TextInputSize } from '../TextInput';

interface HomeTimeFieldComponentProps extends WrappedFieldProps<string> {
    /** Field title, passed through by `CommandForm`. Used as the accessible name. */
    title?: string;
    /**
     * Granularity in seconds. Defaults to `900` — a quarter of an hour.
     *
     * A household schedules on the quarter, and a wheel that steps by one minute makes reaching
     * 17:30 a sixty-flick job on a touchscreen.
     */
    step?: number;
    /** Size step. Defaults to `'md'`. */
    size?: TextInputSize;
}

/** A quarter of an hour, in seconds. */
const quarterHour = 900;

/**
 * Varde-styled clock-time field for `CommandForm` / `CommandDialog`.
 *
 * ```tsx
 * <HomeTimeField<Schedule> value={command => command.startsAt} title='Starts at' step={900} />
 * ```
 *
 * Native `<input type='time'>` for the reasons on {@link HomeDateField}, plus one specific to time:
 * whether the household reads 24-hour or 12-hour clock is a *device* setting, and the native control
 * follows it. A hand-rolled picker has to pick one and will be wrong for somebody.
 *
 * ⚠ **The value is an `'HH:mm'` string and it is a wall-clock reading, not an instant.**
 * `CALENDAR.md` §1 is explicit that a calendar entry's time has no offset to reinterpret, so nothing
 * here builds a `Date` — doing so would attach a timezone to a number that does not have one, and
 * the symptom is an appointment that moves by an hour twice a year.
 *
 * ⚠ **An empty value means "no time given", never midnight.** Do not paper over it with `'00:00'`:
 * `toTimeParts` in `calendarState` deliberately reads midnight as a real time, because the entry
 * that genuinely starts at 00:00 exists and the all-day question is answered by the read model's own
 * `isAllDay` flag instead.
 */
export const HomeTimeField = asCommandFormField<HomeTimeFieldComponentProps>(
    props => (
        <TextInput
            type='time'
            value={props.value}
            onChange={props.onChange}
            onBlur={props.onBlur}
            required={props.required}
            aria-label={props.title}
            step={props.step ?? quarterHour}
            iconLeft='clock'
            size={props.size ?? 'md'}
            invalid={props.invalid}
        />
    ),
    {
        defaultValue: '',
        // CommandForm hands the raw change event straight through, so unwrap it.
        extractValue: (event: unknown) => {
            if (event && typeof event === 'object' && 'target' in event) {
                return (event as ChangeEvent<HTMLInputElement>).target.value;
            }
            return String(event ?? '');
        },
    }
);

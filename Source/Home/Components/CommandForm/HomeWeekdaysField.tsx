import { asCommandFormField, type WrappedFieldProps } from '@cratis/arc.react/commands';

import { Weekdays, WeekdayToggle } from '../WeekdayToggle';

interface HomeWeekdaysFieldComponentProps extends WrappedFieldProps<number> {
    /** Field title, passed through by `CommandForm`. Used as the accessible name. */
    title?: string;
    /** Hide the Every day / School days / Weekend shortcuts. */
    hideShortcuts?: boolean;
}

/**
 * HomeApp weekday-mask field for `CommandForm` / `CommandDialog`.
 *
 * ```tsx
 * <HomeWeekdaysField<Define>
 *     value={command => command.schedule}
 *     title='Which days?'
 *     required
 * />
 * ```
 *
 * The bound value is the seven-bit `Weekdays` flags mask, sent to the backend as
 * a number. The default is `Weekdays.none`, which the `DefineValidator` rejects —
 * on purpose, so a parent has to make an explicit choice rather than silently
 * defining a chore nobody is ever expected to do.
 */
export const HomeWeekdaysField = asCommandFormField<HomeWeekdaysFieldComponentProps>(
    props => (
        <WeekdayToggle
            value={props.value}
            onChange={value => props.onChange(value)}
            invalid={props.invalid}
            hideShortcuts={props.hideShortcuts}
            ariaLabel={props.title}
        />
    ),
    {
        defaultValue: Weekdays.none,
        extractValue: (value: unknown) => {
            const parsed = typeof value === 'number' ? value : Number(value);
            return Number.isFinite(parsed) ? parsed : Weekdays.none;
        },
    }
);

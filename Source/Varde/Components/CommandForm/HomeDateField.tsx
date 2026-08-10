import { asCommandFormField, type WrappedFieldProps } from '@cratis/arc.react/commands';
import type { ChangeEvent } from 'react';

import { TextInput, type TextInputSize } from '../TextInput';

interface HomeDateFieldComponentProps extends WrappedFieldProps<string> {
    /** Field title, passed through by `CommandForm`. Used as the accessible name. */
    title?: string;
    /** Earliest day the picker will accept, as `'YYYY-MM-DD'`. */
    min?: string;
    /** Latest day the picker will accept, as `'YYYY-MM-DD'`. */
    max?: string;
    /** Size step. Defaults to `'md'`. */
    size?: TextInputSize;
}

/**
 * Varde-styled day field for `CommandForm` / `CommandDialog`.
 *
 * ```tsx
 * <HomeDateField<Schedule> value={command => command.on} title='Which day?' required />
 * ```
 *
 * **A native `<input type='date'>`, deliberately.** A hand-built calendar popover is a large amount
 * of surface to get wrong — keyboard traps, focus restoration, month boundaries, two languages of
 * month name — and every platform already ships one that a household knows how to use. On the
 * kitchen tablet the native control opens the OS date wheel, which is a far better target than any
 * grid of 12 px day numbers this project would draw.
 *
 * ⚠ **The value is a `'YYYY-MM-DD'` string, which is exactly what a `DateOnly` property wants on the
 * wire.** No parsing, no `Date`, and therefore no timezone: constructing a `Date` to hand to a
 * command is how a day chosen in the evening becomes the day before on the server. Read it back with
 * `toDateParts` from `Locales/dates`, which already tolerates this shape.
 *
 * The empty string is the unset value rather than `undefined`, because that is what the native
 * control reports when it is cleared, and round-tripping it through anything else reintroduces the
 * unset-sentinel question the shared date module exists to answer once.
 */
export const HomeDateField = asCommandFormField<HomeDateFieldComponentProps>(
    props => (
        <TextInput
            type='date'
            value={props.value}
            onChange={props.onChange}
            onBlur={props.onBlur}
            required={props.required}
            aria-label={props.title}
            min={props.min}
            max={props.max}
            iconLeft='calendar'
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

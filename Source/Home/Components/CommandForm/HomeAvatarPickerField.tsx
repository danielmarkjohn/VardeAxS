import { asCommandFormField, type WrappedFieldProps } from '@cratis/arc.react/commands';

import { AvatarPicker, type AvatarOption } from '../AvatarPicker';

interface HomeAvatarPickerFieldComponentProps extends WrappedFieldProps<string> {
    /** Field title, passed through by `CommandForm`. Used as the accessible name. */
    title?: string;
    /** Which avatars to offer. Defaults to the built-in catalogue. */
    options?: AvatarOption[];
    /** Keys already used by other members — shown, but not selectable. */
    taken?: string[];
}

/**
 * HomeApp avatar-picker field for `CommandForm` / `CommandDialog`.
 *
 * ```tsx
 * <HomeAvatarPickerField<Add>
 *     value={command => command.avatar}
 *     title='Pick a picture'
 *     taken={members.map(m => m.avatar)}
 *     required
 * />
 * ```
 *
 * The bound value is the avatar KEY (`'fox'`), matching `Home.Common.Avatar` —
 * never an image path and never an emoji, so the artwork can be redrawn without
 * rewriting the event stream.
 *
 * This field is load-bearing for authentication, not decoration: the picture
 * chosen here is what a seven-year-old taps on to sign in.
 */
export const HomeAvatarPickerField = asCommandFormField<HomeAvatarPickerFieldComponentProps>(
    props => (
        <AvatarPicker
            value={props.value}
            onChange={value => props.onChange(value)}
            options={props.options}
            taken={props.taken}
            invalid={props.invalid}
            ariaLabel={props.title}
        />
    ),
    {
        defaultValue: '',
        extractValue: (value: unknown) => String(value ?? ''),
    }
);

import { asCommandFormField, type WrappedFieldProps } from '@cratis/arc.react/commands';
import type { ChangeEvent } from 'react';

import { TextInput, type TextInputSize } from '../TextInput';
import type { IconName } from '../Icon';

interface HomeTextFieldComponentProps extends WrappedFieldProps<string> {
    /** Field title, passed through by `CommandForm`. Used as the accessible name. */
    title?: string;
    /** Input type. Defaults to `'text'`. */
    type?: 'text' | 'search' | 'url' | 'email' | 'tel';
    /** Placeholder text. */
    placeholder?: string;
    /** Icon inside the field, on the left. */
    iconLeft?: IconName;
    /** Static unit suffix. */
    suffix?: string;
    /** Size step. Defaults to `'md'`. */
    size?: TextInputSize;
    /** Cap the number of characters — chore titles have to fit a card. */
    maxLength?: number;
}

/**
 * HomeApp-styled text field for `CommandForm` / `CommandDialog`.
 *
 * Binds to the command instance through the typed accessor lambda:
 *
 * ```tsx
 * <HomeTextField<Define>
 *     value={command => command.title}
 *     title='What is it called?'
 *     placeholder='Empty the dishwasher'
 *     maxLength={40}
 *     required
 * />
 * ```
 *
 * Renders only the bare control — the label and the validation message are drawn
 * by the form's own field container, so putting them here would double them.
 */
export const HomeTextField = asCommandFormField<HomeTextFieldComponentProps>(
    props => (
        <TextInput
            type={props.type ?? 'text'}
            value={props.value}
            onChange={props.onChange}
            onBlur={props.onBlur}
            required={props.required}
            aria-label={props.title ?? props.placeholder}
            placeholder={props.placeholder}
            iconLeft={props.iconLeft}
            suffix={props.suffix}
            size={props.size ?? 'md'}
            maxLength={props.maxLength}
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

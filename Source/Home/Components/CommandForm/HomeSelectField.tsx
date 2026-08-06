import { asCommandFormField, type WrappedFieldProps } from '@cratis/arc.react/commands';

import { Select, type SelectOption, type SelectSize } from '../Select';

interface HomeSelectFieldComponentProps<TValue extends string | number>
    extends WrappedFieldProps<TValue> {
    /** Field title, passed through by `CommandForm`. Used as the accessible name. */
    title?: string;
    /** The options to choose from. */
    options: SelectOption<TValue>[];
    /** Shown when nothing is selected. */
    placeholder?: string;
    /** Size step. Defaults to `'md'`. */
    size?: SelectSize;
    /** Show a search box — use above roughly ten options. */
    filter?: boolean;
    /** Allow clearing back to nothing. */
    clearable?: boolean;
}

/**
 * The generic builder. Exposed so a caller with an exotic value type can mint
 * its own strongly-typed field, rather than casting at every use site.
 */
export const buildHomeSelectField = <TValue extends string | number>() =>
    asCommandFormField<HomeSelectFieldComponentProps<TValue>>(
        props => (
            <Select<TValue>
                value={props.value}
                options={props.options}
                onChange={value => props.onChange(value)}
                onBlur={props.onBlur}
                placeholder={props.placeholder}
                size={props.size ?? 'md'}
                filter={props.filter}
                clearable={props.clearable}
                invalid={props.invalid}
                ariaLabel={props.title ?? props.placeholder}
            />
        ),
        {
            defaultValue: '' as unknown as TValue,
            extractValue: (value: unknown) => value as TValue,
        }
    );

/**
 * HomeApp-styled single-choice field for `CommandForm` / `CommandDialog`.
 *
 * ```tsx
 * <HomeSelectField<Define>
 *     value={command => command.assignedTo}
 *     title='Who does it?'
 *     placeholder='Anyone'
 *     options={members.map(m => ({ value: m.id, label: m.name }))}
 * />
 * ```
 *
 * For two-to-four choices bound to an enum, prefer a segmented control or the
 * dedicated `HomeDifficultyField` / `HomeWeekdaysField` — a dropdown hides its
 * options behind a tap, which is the wrong trade when there are only three.
 */
export const HomeSelectField = buildHomeSelectField<string | number>();

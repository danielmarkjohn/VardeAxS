import { asCommandFormField, type WrappedFieldProps } from '@cratis/arc.react/commands';

import { NumberInput } from '../NumberInput';

interface HomeNumberFieldComponentProps extends WrappedFieldProps<number> {
    /** Field title, passed through by `CommandForm`. Used as the accessible name. */
    title?: string;
    /** Placeholder text. */
    placeholder?: string;
    /** Static suffix rendered inside the field — `' kr'`, `' xp'`. */
    suffix?: string;
    /** Static prefix rendered inside the field. */
    prefix?: string;
    /** Lowest accepted value. */
    min?: number;
    /** Highest accepted value. */
    max?: number;
    /** Step for the +/- buttons. Defaults to `1`. */
    step?: number;
    /** Show the stepper buttons. Defaults to `true`. */
    showButtons?: boolean;
}

/**
 * HomeApp-styled numeric field for `CommandForm` / `CommandDialog`.
 *
 * ```tsx
 * <HomeNumberField<Define>
 *     value={command => command.baseReward}
 *     title='What does it pay?'
 *     suffix=' kr'
 *     min={0}
 *     max={500}
 * />
 * ```
 *
 * Whole numbers only, matching `RewardAmount` and `ExperiencePoints`: a reward is
 * handed over as coins by a parent, and there is no way to pay a child 3.75 kr.
 */
export const HomeNumberField = asCommandFormField<HomeNumberFieldComponentProps>(
    props => (
        <NumberInput
            value={props.value}
            onChange={value => props.onChange(value ?? 0)}
            onBlur={props.onBlur}
            ariaLabel={props.title ?? props.placeholder}
            placeholder={props.placeholder}
            suffix={props.suffix}
            prefix={props.prefix}
            min={props.min}
            max={props.max}
            step={props.step ?? 1}
            showButtons={props.showButtons ?? true}
            fractionDigits={0}
            invalid={props.invalid}
        />
    ),
    {
        defaultValue: 0,
        extractValue: (value: unknown) => {
            if (value === null || value === undefined) return 0;
            const parsed = typeof value === 'number' ? value : Number(value);
            return Number.isFinite(parsed) ? parsed : 0;
        },
    }
);

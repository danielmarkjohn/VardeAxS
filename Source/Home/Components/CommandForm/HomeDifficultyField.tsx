import { asCommandFormField, type WrappedFieldProps } from '@cratis/arc.react/commands';

import { DifficultyPicker, minDifficulty } from '../Difficulty';

interface HomeDifficultyFieldComponentProps extends WrappedFieldProps<number> {
    /** Field title, passed through by `CommandForm`. Used as the accessible name. */
    title?: string;
}

/**
 * HomeApp difficulty field (1–10) for `CommandForm` / `CommandDialog`.
 *
 * ```tsx
 * <HomeDifficultyField<Define>
 *     value={command => command.difficulty}
 *     title='How hard is it?'
 *     required
 * />
 * ```
 *
 * Difficulty is the single number that decides how fast a chore stops paying a
 * member who has levelled past it, so it gets a control of its own rather than a
 * bare number input: ten discrete, labelled buttons make the scale — and the
 * consequence — visible while the parent is choosing.
 */
export const HomeDifficultyField = asCommandFormField<HomeDifficultyFieldComponentProps>(
    props => (
        <DifficultyPicker
            value={props.value || minDifficulty}
            onChange={value => props.onChange(value)}
            invalid={props.invalid}
            ariaLabel={props.title}
        />
    ),
    {
        defaultValue: minDifficulty,
        extractValue: (value: unknown) => {
            const parsed = typeof value === 'number' ? value : Number(value);
            return Number.isFinite(parsed) ? parsed : minDifficulty;
        },
    }
);

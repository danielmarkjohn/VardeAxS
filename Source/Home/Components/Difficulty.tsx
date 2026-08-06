import strings, { format } from 'Strings';

import { cn } from './cn';
import { pressable, transitionFast } from './styles';

/** The lowest difficulty a chore can have — mirrors `Difficulty.Easiest`. */
export const minDifficulty = 1;

/** The highest difficulty a chore can have — mirrors `Difficulty.Hardest`. */
export const maxDifficulty = 10;

/** Number of bars the meter draws. Ten dots is unreadable at a glance; five is not. */
const meterSteps = 5;

/**
 * Words for the 1–10 scale.
 *
 * Short, concrete, and inside a seven-year-old's vocabulary. The number is still
 * exposed to assistive tech, but nothing on a child surface asks her to
 * interpret "difficulty: 7".
 */
export const difficultyLabel = (value: number): string => {
    const words = strings.common.difficulty;
    if (value <= 2) return words.easyPeasy;
    if (value <= 4) return words.easy;
    if (value <= 6) return words.medium;
    if (value <= 8) return words.hard;
    return words.bossLevel;
};

/** Size steps for {@link DifficultyMeter}. */
export type DifficultyMeterSize = 'sm' | 'md' | 'lg';

/** Props for {@link DifficultyMeter}. */
export interface DifficultyMeterProps {
    /** The chore's difficulty, 1–10. */
    value: number;
    /** Size step. Defaults to `'md'`. */
    size?: DifficultyMeterSize;
    /** Show the word next to the bars. Defaults to `true`. */
    showLabel?: boolean;
    /** Draw in the muted palette — for locked or already-done chores. */
    dimmed?: boolean;
    className?: string;
}

const barSizes: Record<DifficultyMeterSize, string> = {
    sm: 'h-1.5 w-3',
    md: 'h-2 w-4',
    lg: 'h-3 w-6',
};

const labelSizes: Record<DifficultyMeterSize, string> = {
    sm: 'text-home-caption',
    md: 'text-home-body-s',
    lg: 'text-home-body',
};

const clampDifficulty = (value: number): number =>
    Math.min(maxDifficulty, Math.max(minDifficulty, Math.round(value)));

/** Read-only difficulty indicator: five bars plus a word. */
export const DifficultyMeter = ({
    value,
    size = 'md',
    showLabel = true,
    dimmed = false,
    className,
}: DifficultyMeterProps) => {
    const difficulty = clampDifficulty(value);
    const filled = Math.ceil((difficulty / maxDifficulty) * meterSteps);

    return (
        <span
            className={cn('inline-flex items-center gap-2', className)}
            role='img'
            aria-label={format(strings.common.difficulty.meter, {
                value: difficulty,
                max: maxDifficulty,
                word: difficultyLabel(difficulty),
            })}
        >
            <span aria-hidden='true' className='inline-flex items-center gap-1'>
                {Array.from({ length: meterSteps }, (_, index) => (
                    <span
                        key={index}
                        className={cn(
                            'rounded-home-pill',
                            barSizes[size],
                            index < filled
                                ? dimmed
                                    ? 'bg-home-locked-fill'
                                    : 'bg-home-primary-400'
                                : 'bg-home-muted'
                        )}
                    />
                ))}
            </span>
            {showLabel && (
                <span
                    aria-hidden='true'
                    className={cn(
                        'font-semibold',
                        dimmed ? 'text-home-text-tertiary' : 'text-home-text-secondary',
                        labelSizes[size]
                    )}
                >
                    {difficultyLabel(difficulty)}
                </span>
            )}
        </span>
    );
};

/** Props for {@link DifficultyPicker}. */
export interface DifficultyPickerProps {
    /** Currently chosen difficulty, 1–10. */
    value: number;
    /** Called with the new difficulty. */
    onChange: (value: number) => void;
    /** Disable the whole control. */
    disabled?: boolean;
    /** Render in the error state. */
    invalid?: boolean;
    /** Accessible name — set this when there is no visible `<label>`. */
    ariaLabel?: string;
    className?: string;
}

/**
 * The 1–10 difficulty control on the chore definition form.
 *
 * A radio group of ten numbered buttons rather than a slider: a slider has no
 * discrete stops a parent can aim at on a touch screen, gives no keyboard
 * affordance worth the name, and hides the fact that this is the single number
 * that decides how fast the chore stops paying.
 */
export const DifficultyPicker = ({
    value,
    onChange,
    disabled = false,
    invalid = false,
    ariaLabel,
    className,
}: DifficultyPickerProps) => (
    <div
        role='radiogroup'
        aria-label={ariaLabel ?? strings.common.difficulty.label}
        aria-invalid={invalid || undefined}
        className={cn('flex flex-col gap-2', className)}
    >
        <div className='flex flex-wrap gap-2'>
            {Array.from({ length: maxDifficulty }, (_, index) => {
                const level = index + 1;
                const selected = clampDifficulty(value) === level;
                return (
                    <button
                        key={level}
                        type='button'
                        role='radio'
                        aria-checked={selected}
                        disabled={disabled}
                        onClick={() => onChange(level)}
                        className={cn(
                            'inline-flex items-center justify-center size-tap rounded-home-md border-2 font-bold home-tnum',
                            'text-home-body',
                            transitionFast,
                            pressable,
                            'home-focus-ring',
                            'disabled:opacity-50 disabled:cursor-not-allowed',
                            selected
                                ? 'bg-home-primary-500 border-home-primary-500 text-home-primary-on'
                                : 'bg-home-surface border-home-border-default text-home-text-secondary hover:bg-home-subtle',
                            invalid && !selected && 'border-home-overdue-border'
                        )}
                    >
                        {level}
                    </button>
                );
            })}
        </div>
        <p className='text-home-body-s text-home-text-tertiary'>
            {difficultyLabel(clampDifficulty(value))} — a chore stops paying full price once a
            member&apos;s level climbs past this number.
        </p>
    </div>
);

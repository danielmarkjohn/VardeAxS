import strings, { format } from 'Strings';

import { cn } from './cn';

/** The lowest level a chore can unlock at — mirrors `Level.Start`. */
export const lowestUnlockLevel = 1;

/**
 * The level at which the meter draws full.
 *
 * ⚠ This is a **drawing scale, not a domain limit**. The model's ceiling is
 * `Levelling.MaxLevel`, which is 50, and both chore and reward forms let a parent
 * author an `unlocksAt` anywhere in `1…50`. Five bars spread over fifty levels
 * would put every chore a real household ever writes into the first bar, so the
 * meter saturates here instead and the bars stay worth looking at.
 *
 * A chore that unlocks above this draws full and reads "opens near the top",
 * which stays true as a summary. The **number is never clamped** — see
 * {@link UnlockMeter} — because a bar is an impression and the announced level is
 * a fact, and only one of those is allowed to round.
 */
export const unlockMeterCeiling = 10;

/** Number of bars the meter draws. Ten dots is unreadable at a glance; five is not. */
const meterSteps = 5;

/**
 * Words for where a chore sits on the ladder.
 *
 * Short, concrete, and inside a seven-year-old's vocabulary. The number is still
 * exposed to assistive tech, but nothing on a child surface asks her to interpret
 * "level 7".
 *
 * ⚠ These words say **when a chore opens**, never how hard it is. "Easy" is an
 * evaluation of the task that becomes an evaluation of the person the moment she
 * finds it hard, and a household-wide difficulty scale is systematically wrong
 * about a spiky profile in a way its owner will notice and cannot argue with.
 */
export const unlockLabel = (value: number): string => {
    const words = strings.common.unlock;
    if (value <= 2) return words.fromTheStart;
    if (value <= 4) return words.early;
    if (value <= 6) return words.midway;
    if (value <= 8) return words.later;
    return words.nearTheTop;
};

/** Size steps for {@link UnlockMeter}. */
export type UnlockMeterSize = 'sm' | 'md' | 'lg';

/** Props for {@link UnlockMeter}. */
export interface UnlockMeterProps {
    /** The level this chore unlocks at. `1` means it is open from the start. */
    unlocksAt: number;
    /** Size step. Defaults to `'md'`. */
    size?: UnlockMeterSize;
    /** Show the word next to the bars. Defaults to `true`. */
    showLabel?: boolean;
    /** Draw in the muted palette — for locked or already-done chores. */
    dimmed?: boolean;
    className?: string;
}

const barSizes: Record<UnlockMeterSize, string> = {
    sm: 'h-1.5 w-3',
    md: 'h-2 w-4',
    lg: 'h-3 w-6',
};

const labelSizes: Record<UnlockMeterSize, string> = {
    sm: 'text-home-caption',
    md: 'text-home-body-s',
    lg: 'text-home-body',
};

/**
 * How many bars a level fills. Saturates at {@link unlockMeterCeiling}; the level
 * itself is never put through this.
 */
const barsFor = (unlocksAt: number): number => {
    const onScale = Math.min(
        unlockMeterCeiling,
        Math.max(lowestUnlockLevel, Math.round(unlocksAt))
    );
    return Math.ceil((onScale / unlockMeterCeiling) * meterSteps);
};

/**
 * Read-only indicator of when a chore opens: five bars plus a word.
 *
 * It renders `unlocksAt` — the level that *reveals* the chore. It is deliberately
 * not a difficulty meter, and must never become one again: a level gates
 * availability and never changes a price, so there is no number here describing
 * how hard the household thinks a job is. See
 * `Planning/Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md`.
 *
 * The accessible name carries the real level, unrounded and with no "out of" in
 * it. "Level 3 of 10" is difficulty phrasing — it reads as three-tenths hard —
 * and it also becomes a lie the moment a parent authors a chore above the
 * drawing ceiling.
 */
export const UnlockMeter = ({
    unlocksAt,
    size = 'md',
    showLabel = true,
    dimmed = false,
    className,
}: UnlockMeterProps) => {
    const filled = barsFor(unlocksAt);
    const word = unlockLabel(unlocksAt);

    return (
        <span
            className={cn('inline-flex items-center gap-2', className)}
            role='img'
            aria-label={format(strings.common.unlock.meter, { level: unlocksAt, word })}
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
                    {word}
                </span>
            )}
        </span>
    );
};

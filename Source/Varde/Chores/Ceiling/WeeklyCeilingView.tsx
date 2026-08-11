import { Card, CoinAmount, helperText } from 'Components';
import strings, { format } from 'Strings';

import type { CeilingNote } from './weeklyCeilingState';

/** Props for {@link WeeklyCeilingView}. */
export interface WeeklyCeilingViewProps {
    /** The figures to draw, already decided. */
    note: CeilingNote;
}

/**
 * What the published board can pay in a week.
 *
 * ⚠ **A ceiling, not a budget, and every choice here follows from that.** There is no limit field,
 * no bar to fill, no red state and no alert — a budget has an overspend, an overspend has a culprit,
 * and the culprit would be a child who did too many chores. The card is drawn in the ordinary
 * surface tone with the amount in `plain`, exactly as a chore's price is drawn in the table beside
 * it, because this is a reference figure and not a warning.
 *
 * ⚠ **And it is about the board, never about a person.** No name appears here, nothing counts what
 * anybody has done, and there is nothing to compare against. The number moves when a parent
 * publishes, retires or re-prices a chore — never when a child does one. A row breaking it down by
 * member is the change this component exists to refuse.
 *
 * The explanation under the figure is not decoration. A household of two gets twice the figure for
 * the same chore, because a chore everybody owes separately is earned separately by each of them,
 * and a parent who cannot account for a surprising number stops trusting the instrument rather than
 * the arithmetic.
 */
export const WeeklyCeilingView = ({ note }: WeeklyCeilingViewProps) => {
    const copy = strings.parent.ceiling;

    if (!note.paysAnything) {
        return (
            <Card padding='sm' tone='subtle' elevated={false}>
                <p className={helperText}>{copy.nothing}</p>
            </Card>
        );
    }

    return (
        <Card padding='md' tone='subtle' elevated={false} className='flex flex-col gap-2'>
            <h2 className='text-home-body-s font-bold uppercase tracking-[0.07em] text-home-text-tertiary'>
                {copy.title}
            </h2>

            <p className='flex flex-wrap items-baseline gap-2'>
                <CoinAmount amount={note.now} size='lg' tone='plain' showIcon={false} />
                <span className='text-home-body text-home-text-secondary'>{copy.aWeek}</span>
            </p>

            <p className={helperText}>{copy.howItIsCounted}</p>

            {/* Only when the ladder is actually holding something back. Two figures that agree are
                one figure printed twice, and the second reads as a distinction a parent has to work
                out. */}
            {note.growsFurther && (
                <p className='text-home-body-s text-home-text-secondary'>
                    {format(copy.whenUnlocked, { amount: note.whenFullyUnlocked })}
                </p>
            )}

            {/* What sits between the two figures — though deliberately not claimed to be all of it,
                because a chore already open to one member is also worth more once a second reaches
                it. */}
            {note.lockedChores > 0 && (
                <p className={helperText}>
                    {note.lockedChores === 1
                        ? copy.lockedOne
                        : format(copy.lockedMany, { count: note.lockedChores })}
                </p>
            )}
        </Card>
    );
};

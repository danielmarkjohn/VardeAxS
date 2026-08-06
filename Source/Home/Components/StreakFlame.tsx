import strings, { format } from 'Strings';

import { cn } from './cn';
import { Icon } from './Icon';

/** Size steps for {@link StreakFlame}. */
export type StreakFlameSize = 'sm' | 'md' | 'lg' | 'kiosk';

/** Props for {@link StreakFlame}. */
export interface StreakFlameProps {
    /** Consecutive days with at least one chore done. `0` renders the cold state. */
    days: number;
    /** Size step. Defaults to `'md'`. */
    size?: StreakFlameSize;
    /** Hide the "days" word and show only the number. Useful in tight rows. */
    compact?: boolean;
    /**
     * The streak is still alive but nothing has been done today — the flame is
     * drawn dimmed with a "keep it going" affordance rather than lit.
     */
    atRisk?: boolean;
    className?: string;
}

const containerSizes: Record<StreakFlameSize, string> = {
    sm: 'gap-1.5 px-2.5 py-1 text-home-body-s',
    md: 'gap-2 px-3 py-1.5 text-home-body',
    lg: 'gap-2.5 px-4 py-2 text-home-body-l',
    kiosk: 'gap-3 px-5 py-3 text-home-title-s',
};

const iconSizes: Record<StreakFlameSize, number> = {
    sm: 18,
    md: 22,
    lg: 28,
    kiosk: 40,
};

/**
 * The streak flame.
 *
 * A streak is the one mechanic in HomeApp that can actively make a child feel
 * bad, so it is drawn with restraint:
 *   • Zero is a *cold* flame with no number and no red — "not started", never
 *     "you failed".
 *   • A broken streak is never announced, mourned, or animated. It simply is not
 *     there the next morning.
 *   • `atRisk` is a gentle dim plus a caption, shown only on the member's own
 *     board. It is never shown on the shared kiosk board, where it would become
 *     a public shaming device between siblings.
 */
export const StreakFlame = ({
    days,
    size = 'md',
    compact = false,
    atRisk = false,
    className,
}: StreakFlameProps) => {
    const lit = days > 0;

    // One string for both the spoken and the visible form. It used to be `days === 1 ? 'day' :
    // 'days'` inline, which is English hardcoded onto a Norwegian child's board — and the phrasing
    // in each tree is already written to read correctly at one as well as at seven, so no plural
    // rules are needed on either side.
    const spoken = lit ? format(strings.progression.streak.days, { days }) : strings.progression.streak.none;

    return (
        <span
            role='img'
            aria-label={spoken}
            className={cn(
                'inline-flex items-center rounded-home-pill font-bold home-tnum select-none',
                lit ? 'bg-home-streak-soft text-home-streak-ink' : 'bg-home-locked-soft text-home-locked-ink',
                atRisk && 'opacity-70',
                containerSizes[size],
                className
            )}
        >
            <Icon
                name='flame'
                size={iconSizes[size]}
                strokeWidth={2.2}
                className={cn(lit && !atRisk && 'animate-home-flame')}
            />
            <span aria-hidden='true'>{compact ? (lit ? days : '–') : spoken}</span>
        </span>
    );
};

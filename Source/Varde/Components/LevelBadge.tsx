import strings, { format } from 'Strings';

import { cn } from './cn';

/** Size steps for {@link LevelBadge}. */
export type LevelBadgeSize = 'sm' | 'md' | 'lg' | 'kiosk';

/** Props for {@link LevelBadge}. */
export interface LevelBadgeProps {
    /** The member's level (1–50). */
    level: number;
    /** Size step. Defaults to `'md'`. */
    size?: LevelBadgeSize;
    /** Play the level-up pop. Turn it off again once the celebration is over. */
    celebrating?: boolean;
    /** Show the word "Level" above the number. Defaults to `true` from `'lg'` up. */
    showCaption?: boolean;
    className?: string;
}

const containerSizes: Record<LevelBadgeSize, string> = {
    sm: 'size-12',
    md: 'size-16',
    lg: 'size-24',
    kiosk: 'size-36',
};

const numberSizes: Record<LevelBadgeSize, string> = {
    sm: 'text-home-body-l',
    md: 'text-home-title-s',
    lg: 'text-home-title-l',
    kiosk: 'text-home-hero',
};

const captionSizes: Record<LevelBadgeSize, string> = {
    sm: 'text-home-caption',
    md: 'text-home-caption',
    lg: 'text-home-body-s',
    kiosk: 'text-home-body-l',
};

const ringSizes: Record<LevelBadgeSize, string> = {
    sm: 'ring-2',
    md: 'ring-[3px]',
    lg: 'ring-4',
    kiosk: 'ring-[6px]',
};

/**
 * The member's level, as a coin-shaped badge.
 *
 * Deliberately reads as a medal rather than a metric: a purple disc with a gold
 * rim, the number as large as it can be, no decimals and no "/50". A ceiling
 * shown next to a level turns a reward into a measure of how far you still are
 * from the end, which is the opposite of the intent.
 */
export const LevelBadge = ({
    level,
    size = 'md',
    celebrating = false,
    showCaption,
    className,
}: LevelBadgeProps) => {
    const withCaption = showCaption ?? (size === 'lg' || size === 'kiosk');

    return (
        <span
            role='img'
            aria-label={format(strings.progression.level, { level })}
            className={cn(
                'inline-flex flex-col items-center justify-center shrink-0 rounded-home-pill',
                'bg-home-level-fill text-home-level-on font-bold leading-none select-none',
                'shadow-home-md ring-home-level-ring',
                ringSizes[size],
                containerSizes[size],
                /* Same hook as the chore card's status disc, so a level-up and a completion obey one
                   setting rather than two. See `tokens.css` section 7. */
                celebrating && 'home-celebrate-pop animate-home-pop',
                className
            )}
        >
            {withCaption && (
                <span aria-hidden='true' className={cn('font-semibold uppercase tracking-[0.12em] opacity-80', captionSizes[size])}>
                    {strings.progression.levelCaption}
                </span>
            )}
            <span aria-hidden='true' className={cn('home-tnum', numberSizes[size])}>
                {level}
            </span>
        </span>
    );
};

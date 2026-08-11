import strings, { format } from 'Strings';

import { cn } from './cn';

/** Size steps for {@link XpBar}. */
export type XpBarSize = 'sm' | 'md' | 'lg' | 'kiosk';

/** Props for {@link XpBar}. */
export interface XpBarProps {
    /**
     * How far through the current level, `0`–`1`. This is
     * `Levelling.ProgressThroughLevel` from the backend — a derived view of the
     * member's total experience, never an independently stored number.
     */
    progress: number;
    /** The level the bar is filling towards, used for the accessible label. */
    level: number;
    /** Experience still owed before the next level. Omitted at max level. */
    xpToNextLevel?: number;
    /** Size step. Defaults to `'md'`. */
    size?: XpBarSize;
    /** Show the "120 xp to level 6" caption under the bar. Defaults to `true`. */
    showLabel?: boolean;
    /** The member has hit the level cap — the bar is full and stops animating. */
    atMaxLevel?: boolean;
    /**
     * Play the travelling sheen. Turn this on for a few seconds after XP is
     * awarded; leaving it on permanently makes the board feel like it is loading.
     */
    animated?: boolean;
    className?: string;
}

const trackSizes: Record<XpBarSize, string> = {
    sm: 'h-3',
    md: 'h-5',
    lg: 'h-7',
    kiosk: 'h-10',
};

const labelSizes: Record<XpBarSize, string> = {
    sm: 'text-home-caption',
    md: 'text-home-body-s',
    lg: 'text-home-body',
    kiosk: 'text-home-body-l',
};

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * The experience bar.
 *
 * This is the single most-looked-at element in the app and the reason the whole
 * thing works: a seven-year-old cannot read "you have 340 of 500 experience",
 * but she can see a bar that is two thirds full and know exactly what it means.
 *
 * Design constraints that are not negotiable:
 *   • Gold gradient. XP is the ONLY gradient in Varde, which is what makes the
 *     bar findable at a glance on a busy board.
 *   • The bar is DRAWN, not just tinted: `--home-xp-edge` rings the track and
 *     rings the fill, so "how far along" is carried by a boundary rather than
 *     by the difference in brightness between gold and lavender — which is
 *     1.24:1 and fails WCAG 1.4.11 outright. The two rings coincide along the
 *     left, top and bottom of the filled region (the fill is `h-full` inside
 *     the track), so what a person sees is one continuous outline around the
 *     whole bar plus a second vertical stroke where the gold stops. Darkening
 *     the gold was the other honest option and it loses: the gold is the brand,
 *     and it is the only gradient the app has. `tokens.css` carries the
 *     measurements and the reason the track cannot move instead.
 *   • The fill animates its width over ~400 ms so a gain is *seen happening*,
 *     not discovered afterwards. The information is in the final width, so a
 *     reduced-motion user loses nothing.
 *   • It never resets to empty on level-up. See UX.md → Motion: the bar fills to
 *     100 %, the level number flips, and the bar refills from empty as a second
 *     beat, so the child sees the cause before the effect.
 */
export const XpBar = ({
    progress,
    level,
    xpToNextLevel,
    size = 'md',
    showLabel = true,
    atMaxLevel = false,
    animated = false,
    className,
}: XpBarProps) => {
    const fraction = atMaxLevel ? 1 : clamp01(progress);
    const percent = Math.round(fraction * 100);

    return (
        <div className={cn('flex flex-col gap-1.5 w-full', className)}>
            <div
                role='progressbar'
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={
                    atMaxLevel
                        ? format(strings.progression.xpBar.atMaxLevel, { level })
                        : format(strings.progression.xpBar.towardsNextLevel, { percent, level: level + 1 })
                }
                className={cn(
                    'relative w-full overflow-hidden rounded-home-pill bg-home-xp-track',
                    'shadow-home-inset inset-ring-2 inset-ring-home-xp-edge',
                    trackSizes[size]
                )}
            >
                {/* The ring is inset rather than a border so that a zero-width fill draws nothing
                    at all: a `border` keeps its own width and would leave a mark on an empty bar. */}
                {/* `home-celebrate-fill` is the hook `tokens.css` section 7 uses to make the bar
                    jump rather than travel at `Celebration: Still`. The width still changes — the
                    bar is the one element a child who cannot yet read numbers reads, so it may lose
                    its motion and never its answer. */}
                <div
                    className='home-celebrate-fill h-full rounded-home-pill bg-linear-to-r from-home-xp-from to-home-xp-to inset-ring-2 inset-ring-home-xp-edge transition-[width] duration-[var(--home-duration-celebrate)] ease-home-out'
                    style={{ width: `${percent}%` }}
                >
                    {animated && (
                        <span
                            aria-hidden='true'
                            className='block h-full w-1/3 bg-linear-to-r from-transparent via-home-surface/60 to-transparent animate-home-sheen'
                        />
                    )}
                </div>
            </div>

            {showLabel && (
                <p className={cn('home-tnum text-home-text-secondary', labelSizes[size])}>
                    {atMaxLevel
                        ? strings.progression.xpBar.topLevel
                        : xpToNextLevel !== undefined
                          ? format(strings.progression.xpBar.xpToNextLevel, {
                                xp: xpToNextLevel,
                                level: level + 1,
                            })
                          : format(strings.progression.level, { level })}
                </p>
            )}
        </div>
    );
};

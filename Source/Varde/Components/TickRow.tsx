import type { ReactNode } from 'react';

import { cn } from './cn';
import { Icon } from './Icon';
import { pressable, transitionFast } from './styles';

/**
 * Target size of a {@link TickRow}.
 *
 * `child` is not "bigger md" — it is the height at which a seven-year-old hits the row reliably
 * while standing at the wall tablet. Any list she works through uses it.
 */
export type TickRowSize = 'md' | 'child';

/** Props for {@link TickRow}. */
export interface TickRowProps {
    /** What the row is about — an item, a step. Comes from data or `strings`, never a literal. */
    label: ReactNode;
    /** Whether it is done. */
    ticked: boolean;
    /** Called when the row is tapped. Receives what the new state should be. */
    onToggle: (ticked: boolean) => void;
    /** A quieter second line under the label — who it is for, how much, when. */
    detail?: ReactNode;
    /**
     * Content parked at the end of the row, outside the tappable area.
     *
     * Outside on purpose: a control nested inside the row's own button is invalid markup and
     * swallows its own taps. Put a remove button or a drag handle here, not in the label.
     */
    trailing?: ReactNode;
    /** Stop the row responding. The tick still shows the state it is in. */
    disabled?: boolean;
    /** Accessible name, when {@link label} is not plain text. */
    ariaLabel?: string;
    /** Target size. Defaults to `'md'`. */
    size?: TickRowSize;
    /**
     * Let the label run onto more lines instead of being cut off. Defaults to `false`.
     *
     * One line is right for a shopping list, where the rows are nouns and the truncation is what
     * keeps fifty of them scannable. It is wrong for a routine step, which is a *når/så* sentence —
     * "når jeg har pusset tennene, så legger jeg tannbørsten tilbake" — and half a sentence is not a
     * shorter instruction, it is a different one.
     *
     * Opt-in rather than the default, because turning it on everywhere would let one long item on a
     * list of forty reflow the whole column.
     */
    wrap?: boolean;
    className?: string;
}

const sizeClasses: Record<TickRowSize, string> = {
    md: 'min-h-tap gap-3 px-3 py-2 text-home-body',
    child: 'min-h-tap-child gap-4 px-4 py-3 text-home-body-l',
};

const markSizes: Record<TickRowSize, number> = {
    md: 26,
    child: 34,
};

/**
 * One tickable line: a thing on a shopping list, a step in a morning routine.
 *
 * A ticked row is struck through and dimmed rather than removed, and that is the whole design.
 * Nothing in this app takes something away as a consequence of finishing it — a list that empties
 * itself as it is worked destroys the only evidence of the work, and on a routine it removes the
 * one thing a child can look at to see how far she has got.
 *
 * The tick and the label are one button so the target is the whole line rather than a small disc;
 * {@link TickRowProps.trailing} sits outside it because a button inside a button is neither valid
 * nor clickable.
 */
export const TickRow = ({
    label,
    ticked,
    onToggle,
    detail,
    trailing,
    disabled = false,
    ariaLabel,
    size = 'md',
    wrap = false,
    className,
}: TickRowProps) => (
    <div
        className={cn(
            'flex items-center rounded-home-lg border border-home-border-subtle bg-home-surface',
            ticked && 'border-home-done-border bg-home-done-soft',
            transitionFast,
            className
        )}
    >
        <button
            type='button'
            role='checkbox'
            aria-checked={ticked}
            aria-label={ariaLabel}
            disabled={disabled}
            onClick={() => onToggle(!ticked)}
            className={cn(
                'flex min-w-0 flex-1 items-center rounded-home-lg text-left',
                pressable,
                'home-focus-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
                sizeClasses[size]
            )}
        >
            <Icon
                name={ticked ? 'check-circle' : 'circle'}
                size={markSizes[size]}
                strokeWidth={2.2}
                className={ticked ? 'text-home-done-fill' : 'text-home-border-strong'}
            />

            <span className='flex min-w-0 flex-col'>
                <span
                    className={cn(
                        'font-semibold',
                        // `truncate` is three utilities in one, and `overflow-hidden` is the member
                        // of that trio that still clips after `whitespace-normal` has undone the
                        // `nowrap`. Both have to come off together, which is why a caller cannot fix
                        // this from the outside by passing a class down.
                        wrap ? 'break-words whitespace-normal' : 'truncate',
                        ticked
                            ? 'text-home-text-tertiary line-through'
                            : 'text-home-text-primary'
                    )}
                >
                    {label}
                </span>
                {detail && (
                    <span
                        className={cn(
                            'text-home-body-s text-home-text-tertiary',
                            wrap ? 'break-words whitespace-normal' : 'truncate'
                        )}
                    >
                        {detail}
                    </span>
                )}
            </span>
        </button>

        {trailing && <div className='flex shrink-0 items-center gap-1 pr-2'>{trailing}</div>}
    </div>
);

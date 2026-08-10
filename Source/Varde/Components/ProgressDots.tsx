import { cn } from './cn';
import { Icon } from './Icon';

/** One mark in a {@link ProgressDots} row. */
export interface ProgressDot {
    /** Something stable to key the mark on — a step id. */
    readonly key: string;
    /** Whether this one is behind you. */
    readonly done: boolean;
    /** Whether this is the one to do next. Emphasised, never coloured as a warning. */
    readonly next?: boolean;
}

/** Props for {@link ProgressDots}. */
export interface ProgressDotsProps {
    /** The marks, in the order they happen. */
    readonly dots: readonly ProgressDot[];
    /** Edge length of one mark, in pixels. Defaults to `20`. */
    readonly size?: number;
    readonly className?: string;
}

/**
 * How far through a short sequence somebody is: one mark per step, filled as it is finished.
 *
 * **Marks rather than a fraction, and that is the design rather than the decoration.** `2/5` is a
 * completion rate, and a completion rate put in front of a seven-year-old is a score she got on a
 * Friday. A row of marks says the same thing without ever resolving into a number she can be
 * measured by — and it is countable at a glance, which a fraction is not.
 *
 * **Shape-coded as well as coloured**, per `UX.md` §5.4: a filled tick for done and an open ring for
 * not, so removing all colour leaves the row readable. The next mark is drawn with a heavier stroke
 * in the primary accent rather than in a status tone — it is the app pointing, not the app judging.
 *
 * **Hidden from assistive technology.** It is a picture of something the sentence beside it already
 * says better, and a screen reader announcing five ring/tick marks in a row is noise. Always put a
 * real sentence next to it; this component deliberately does not render one, because what is left
 * is phrased differently on every screen.
 */
export const ProgressDots = ({ dots, size = 20, className }: ProgressDotsProps) => (
    <div className={cn('flex items-center gap-1.5', className)} aria-hidden='true'>
        {dots.map(dot => (
            <Icon
                key={dot.key}
                name={dot.done ? 'check-circle' : 'circle'}
                size={size}
                strokeWidth={dot.next ? 2.6 : 2}
                className={
                    dot.done
                        ? 'text-home-done-fill'
                        : dot.next
                          ? 'text-home-primary-600'
                          : 'text-home-border-strong'
                }
            />
        ))}
    </div>
);

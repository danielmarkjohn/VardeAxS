import { cn } from './cn';
import { pressable, transitionFast } from './styles';

/**
 * How big the segments are drawn.
 *
 * `'md'` is the 44 px chrome floor — a row of adult controls, a filter above a parent table.
 * `'child'` is the size at which a seven-year-old hits reliably, and is what any segmented control
 * on a surface she uses must be. Density is bought with layout, never with target size.
 */
export type SegmentedControlSize = 'md' | 'child';

/** One choice in a {@link SegmentedControl}. */
export interface SegmentedOption<TValue extends string> {
    /** The value this segment selects. */
    readonly value: TValue;
    /** What it is called, already localized. */
    readonly label: string;
    /**
     * BCP-47 tag, when this segment's label is not written in the page's language.
     *
     * The language switch is the case this exists for: its two labels are endonyms — `Norsk` and
     * `English`, each in its own language, in both locale trees — so a screen reader has to be told
     * to change voice for one of them.
     */
    readonly lang?: string;
}

/** Props for {@link SegmentedControl}. */
export interface SegmentedControlProps<TValue extends string> {
    /** What the setting is called. Doubles as the group's accessible name, so it is required. */
    readonly label: string;
    /** Which option is in force. */
    readonly value: TValue;
    /** Every option, in the order they are drawn. */
    readonly options: readonly SegmentedOption<TValue>[];
    /** Called with the option that was tapped. */
    readonly onChange: (value: TValue) => void;
    /** Target size. Defaults to `'md'`. */
    readonly size?: SegmentedControlSize;
    /** Draw the caption for assistive tech only, when something beside it already says the word. */
    readonly hideLabel?: boolean;
    /**
     * Stop the row accepting taps, without removing it.
     *
     * For the window while a choice is in flight. Disabled rather than hidden, and the whole row
     * rather than the segments that were not tapped: a control that keeps half its options live
     * while a save is out invites a second tap that races the first.
     */
    readonly disabled?: boolean;
    readonly className?: string;
}

const sizeClasses: Record<SegmentedControlSize, string> = {
    md: 'min-h-tap px-4 text-home-body-s',
    child: 'min-h-tap-child px-6 text-home-body',
};

/**
 * A row of two to four choices, all visible at once.
 *
 * **Not a dropdown, and that is the whole point.** A dropdown on a wall tablet costs a tap and an
 * overlay to show what this shows for free, and — the part that matters more — a control that
 * changes shape between visits can never become muscle memory. The same reasoning is why the member
 * picker keeps showing avatars that are already taken and why the PIN keypad is a fixed grid.
 *
 * `aria-pressed` on plain buttons rather than a radio group: every option is a *command* here
 * ("make it dark", "speak Norwegian") and takes effect on the tap, with nothing to submit. A radio
 * group announces a form control that is waiting for a Save that does not exist.
 *
 * This absorbs a recipe that was hand-rolled in several places before it existed — the language
 * switch, the two device settings, the weekday shortcuts, the dish-tag filters and the week strips
 * were all the same forty characters of Tailwind. Reach for this rather than writing them again;
 * `HomeSelectField`'s documentation has pointed at "a segmented control" since before there was one.
 */
export const SegmentedControl = <TValue extends string>({
    label,
    value,
    options,
    onChange,
    size = 'md',
    hideLabel = false,
    disabled = false,
    className,
}: SegmentedControlProps<TValue>) => (
    <div className={cn('flex flex-col gap-2', className)}>
        {!hideLabel && (
            <span className='text-home-body-s font-semibold text-home-text-secondary'>{label}</span>
        )}

        <div role='group' aria-label={label} className='flex flex-wrap gap-2'>
            {options.map(option => {
                const active = option.value === value;
                return (
                    <button
                        key={option.value}
                        type='button'
                        lang={option.lang}
                        aria-pressed={active}
                        disabled={disabled}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'inline-flex items-center rounded-home-pill border-2 font-semibold',
                            sizeClasses[size],
                            transitionFast,
                            pressable,
                            'home-focus-ring',
                            'disabled:cursor-progress disabled:opacity-60 disabled:active:scale-100',
                            active
                                ? 'border-home-primary-500 bg-home-primary-50 text-home-primary-700'
                                : 'border-home-border-default bg-home-surface text-home-text-secondary hover:bg-home-subtle'
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    </div>
);

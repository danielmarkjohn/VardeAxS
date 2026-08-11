import { cn, pressable, transitionFast } from 'Components';
import { useTheme, type LookName } from 'DesignSystem';
import strings from 'Strings';

/** Props for {@link LookPicker}. */
export interface LookPickerProps {
    /** The look in force. */
    readonly value: LookName | undefined;
    /** Every look on offer, in the order they are drawn. */
    readonly options: readonly LookName[];
    /** Whether this member is on the quiet palette, so the swatches preview it. */
    readonly lowStimulus: boolean;
    /** A save is in flight, so none of them responds. */
    readonly disabled: boolean;
    /** Called with the look the member tapped. */
    readonly onChange: (look: LookName) => void;
}

/**
 * The four looks, as swatches.
 *
 * ── Why swatches and not a `SegmentedControl` ────────────────────────────────────────────────────
 *
 * The three sensory rows next door use one, with at most three word-labelled options. Four options at
 * `child` size is a layout risk at 390 px — and, more to the point, **a look is chosen by looking at
 * it.** A seven-year-old should be able to pick her colours without reading four nouns, which is the
 * same argument `AvatarPicker` makes and the reason this is shaped like that rather than like the
 * rows above it. The names are still there, under the swatches and in the accessible name, for
 * everybody who wants them.
 *
 * ── How a swatch knows a colour that is not the app's ────────────────────────────────────────────
 *
 * ⚠ **It carries `data-look`, `data-theme` and `data-palette` itself**, and `tokens.css` section 8's
 * selectors deliberately do not say `html` so that works. The alternative was a second, hand-copied
 * set of preview colours — a second thing to keep in contrast-check forever, and the first pair of
 * values anybody would let drift. This way a swatch is painted by exactly the tokens that will paint
 * the app when it is tapped, so **it cannot disagree with what choosing it does**, and a look added
 * later needs nothing here.
 *
 * The theme comes from `useTheme` rather than a prop because it is device state this component reads
 * and never decides; a swatch previewing a light canvas on a dark kitchen wall would be showing a
 * screen that does not exist.
 *
 * The palette is passed in rather than read, because it is the *member's* and this component has no
 * business reaching for a member record. It is honoured for the same reason the theme is: a member on
 * the quiet palette must see the looks as she will actually get them, or the swatch is a promise the
 * app does not keep.
 *
 * ── What is deliberately absent ──────────────────────────────────────────────────────────────────
 *
 * ⛔ **No lock, no padlock, no "unlocks at level 5", no seasonal look, and no swatch anybody can see
 * and not have.** `AvatarPicker` greys a taken avatar and that is right there — an avatar genuinely
 * belongs to one member — but a look belongs to nobody, so there is no state here but chosen and not
 * chosen. See the remarks on the `Look` enum for what a locked one would cost.
 */
export const LookPicker = ({
    value,
    options,
    lowStimulus,
    disabled,
    onChange,
}: LookPickerProps) => {
    const { theme } = useTheme();
    const copy = strings.household.preferences.look;

    // Read inside the render so switching language re-reads the tree, and exhaustive over `LookName`
    // so a look added later is a compile error here rather than a nameless swatch on a tablet.
    const nameOf = (look: LookName): string => {
        switch (look) {
            case 'blueberry':
                return copy.blueberry;
            case 'rose':
                return copy.rose;
            case 'fjord':
                return copy.fjord;
            case 'sand':
                return copy.sand;
        }
    };

    return (
        <div role='radiogroup' aria-label={copy.label} className='flex flex-wrap gap-3'>
            {options.map(look => {
                const selected = value === look;

                return (
                    <button
                        key={look}
                        type='button'
                        role='radio'
                        aria-checked={selected}
                        disabled={disabled}
                        onClick={() => onChange(look)}
                        className={cn(
                            'flex min-w-tap-child flex-1 flex-col items-center gap-2 rounded-home-lg border-2 p-3',
                            transitionFast,
                            pressable,
                            'home-focus-ring',
                            selected
                                ? 'border-home-primary-500 bg-home-primary-50'
                                : 'border-home-border-default bg-home-surface hover:bg-home-subtle',
                            disabled && 'cursor-not-allowed opacity-45 active:scale-100'
                        )}
                    >
                        {/*
                         * The swatch proper. It shows the look's PAPER with its ACCENT on top,
                         * because those are the two things a person actually notices changing — a
                         * ramp tier on its own reads as a colour chip rather than as a screen.
                         *
                         * `data-palette` is only written when the member is on the quiet palette,
                         * never as a 'standard' value: section 7 keys on the one value, and an
                         * attribute with an off-state is how somebody eventually writes a rule that
                         * re-enables what a member asked to have turned down.
                         */}
                        <span
                            data-look={look}
                            data-theme={theme}
                            data-palette={lowStimulus ? 'lowStimulus' : undefined}
                            className='flex size-12 items-center justify-center rounded-home-md border border-home-border-default bg-home-canvas'
                        >
                            <span className='size-6 rounded-home-pill bg-home-primary-500' />
                        </span>

                        <span className='text-home-body-s font-semibold text-home-text-secondary'>
                            {nameOf(look)}
                        </span>
                    </button>
                );
            })}
        </div>
    );
};

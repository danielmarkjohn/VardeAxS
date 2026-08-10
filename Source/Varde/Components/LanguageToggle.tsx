import strings, { type Locale } from 'Strings';
import { useLocale } from 'Locales/useLocale';

import { SegmentedControl, type SegmentedControlSize, type SegmentedOption } from './SegmentedControl';

/**
 * How big the two buttons are drawn.
 *
 * `'child'` is used wherever switching back to Norwegian is something a seven-year-old is expected
 * to do herself — which is the whole reason this control is not a dropdown.
 */
export type LanguageToggleSize = SegmentedControlSize;

/** Props for {@link LanguageToggle}. */
export interface LanguageToggleProps {
    /** Hide the "Language" caption and show only the two buttons. */
    hideLabel?: boolean;
    /** Target size of the two buttons. Defaults to `'md'`. */
    size?: LanguageToggleSize;
    className?: string;
}

/**
 * The language switch.
 *
 * Two buttons rather than a dropdown: there are exactly two languages, and a dropdown on a wall
 * tablet costs a tap and an overlay to show what a segmented control shows for free. Both options
 * are always visible for the same reason the avatar picker shows taken avatars — the control must
 * not change shape between visits.
 *
 * Each label is written in its own language (`Norsk`, `English`) in both trees, and each button
 * carries the matching `lang`. A toggle offering "Norwegian" to somebody who only reads Norwegian is
 * a toggle they cannot use, and the endonym is the one word in the control that is guaranteed
 * legible to the person who needs it.
 *
 * Switching takes effect immediately and without a reload: `strings` resolves through the current
 * locale on every read, `<html lang>` is rewritten, the choice is persisted to `localStorage`, and
 * the next command or query carries the new `Accept-Language` — so backend validator messages
 * follow along rather than staying in whatever language the page was opened in.
 */
export const LanguageToggle = ({
    hideLabel = false,
    size = 'md',
    className,
}: LanguageToggleProps) => {
    const { locale, setLocale } = useLocale();

    // Read inside the render: `strings` resolves against whichever language is active at the moment
    // it is touched, so a module constant would freeze both labels in the boot language.
    const options: readonly SegmentedOption<Locale>[] = [
        { value: 'no', label: strings.common.language.no, lang: 'nb-NO' },
        { value: 'en', label: strings.common.language.en, lang: 'en' },
    ];

    return (
        <SegmentedControl
            label={strings.common.language.label}
            value={locale}
            options={options}
            onChange={setLocale}
            size={size}
            hideLabel={hideLabel}
            className={className}
        />
    );
};

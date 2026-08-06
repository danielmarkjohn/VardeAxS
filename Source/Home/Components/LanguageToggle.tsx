import strings, { type Locale } from 'Strings';
import { useLocale } from 'Locales/useLocale';

import { cn } from './cn';
import { pressable, transitionFast } from './styles';

/** Props for {@link LanguageToggle}. */
export interface LanguageToggleProps {
    /** Hide the "Language" caption and show only the two buttons. */
    hideLabel?: boolean;
    className?: string;
}

const options: { locale: Locale; label: () => string }[] = [
    { locale: 'no', label: () => strings.common.language.no },
    { locale: 'en', label: () => strings.common.language.en },
];

/**
 * The language switch.
 *
 * Two buttons rather than a dropdown: there are exactly two languages, and a dropdown on a wall
 * tablet costs a tap and an overlay to show what a segmented control shows for free. Both options
 * are always visible for the same reason the avatar picker shows taken avatars — the control must
 * not change shape between visits.
 *
 * Each label is written in its own language (`Norsk`, `English`) in both trees. A toggle offering
 * "Norwegian" to somebody who only reads Norwegian is a toggle they cannot use, and the endonym is
 * the one word in the control that is guaranteed legible to the person who needs it.
 *
 * Switching takes effect immediately and without a reload: `strings` resolves through the current
 * locale on every read, `<html lang>` is rewritten, the choice is persisted to `localStorage`, and
 * the next command or query carries the new `Accept-Language` — so backend validator messages
 * follow along rather than staying in whatever language the page was opened in.
 */
export const LanguageToggle = ({ hideLabel = false, className }: LanguageToggleProps) => {
    const { locale, setLocale } = useLocale();

    return (
        <div className={cn('flex flex-col gap-2', className)}>
            {!hideLabel && (
                <span className='text-home-body-s font-semibold text-home-text-secondary'>
                    {strings.common.language.label}
                </span>
            )}

            <div role='group' aria-label={strings.common.language.label} className='flex gap-2'>
                {options.map(option => {
                    const active = locale === option.locale;
                    return (
                        <button
                            key={option.locale}
                            type='button'
                            lang={option.locale === 'no' ? 'nb-NO' : 'en'}
                            aria-pressed={active}
                            onClick={() => setLocale(option.locale)}
                            className={cn(
                                'inline-flex min-h-tap items-center rounded-home-pill border-2 px-4',
                                'text-home-body-s font-semibold',
                                transitionFast,
                                pressable,
                                'home-focus-ring',
                                active
                                    ? 'border-home-primary-500 bg-home-primary-50 text-home-primary-700'
                                    : 'border-home-border-default bg-home-surface text-home-text-secondary hover:bg-home-subtle'
                            )}
                        >
                            {option.label()}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

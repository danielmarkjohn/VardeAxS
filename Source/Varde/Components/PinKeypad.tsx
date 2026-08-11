import { useCallback, useEffect } from 'react';
import strings, { format } from 'Strings';

import { cn } from './cn';
import { Icon } from './Icon';
import { pressable, transitionFast } from './styles';

/** Props for {@link PinKeypad}. */
export interface PinKeypadProps {
    /** The digits entered so far. Controlled. */
    value: string;
    /** Called with the new digit string on every press. */
    onChange: (value: string) => void;
    /** Called once the last digit is entered. Submit from here — never a button. */
    onComplete?: (pin: string) => void;
    /** How many digits. Defaults to `4` — mirrors `Pin.Length`. */
    length?: number;
    /** Error message to show under the dots. Triggers the shake. */
    error?: string | null;
    /** A sign-in attempt is in flight. */
    busy?: boolean;
    /** Locked out, or no member selected yet. */
    disabled?: boolean;
    /** Show a "go back" affordance above the keypad. */
    onCancel?: () => void;
    /** Accessible name for the whole control. Defaults to `strings.identity.pin.label`. */
    ariaLabel?: string;
    className?: string;
}

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * The 4-digit PIN keypad.
 *
 * Deliberately not an `<input type="password">` with a soft keyboard:
 *   • A wall tablet's system keyboard covers two thirds of the screen and hides
 *     the member you just picked.
 *   • A seven-year-old can find a big "7" on a fixed grid far faster than on a
 *     shifting keyboard, and the grid never moves between visits, so entering
 *     the PIN becomes muscle memory rather than reading.
 *   • There is nothing to autofill and nothing worth a password manager: this is
 *     a household-LAN convenience credential whose only job is stopping a
 *     sibling from claiming someone else's chores.
 *
 * There is no submit button. The PIN submits itself on the last digit, because
 * "now press OK" is one more thing to explain, and a wrong PIN is recoverable in
 * one tap.
 */
export const PinKeypad = ({
    value,
    onChange,
    onComplete,
    length = 4,
    error,
    busy = false,
    disabled = false,
    onCancel,
    ariaLabel,
    className,
}: PinKeypadProps) => {
    const inert = disabled || busy;
    const pin = strings.identity.pin;

    const press = useCallback(
        (digit: string) => {
            if (inert || value.length >= length) return;
            const next = value + digit;
            onChange(next);
            if (next.length === length) onComplete?.(next);
        },
        [inert, value, length, onChange, onComplete]
    );

    const backspace = useCallback(() => {
        if (inert || value.length === 0) return;
        onChange(value.slice(0, -1));
    }, [inert, value, onChange]);

    // A parent on a desktop, and any switch/keyboard user, gets the physical
    // number row for free. The grid stays the primary affordance.
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key >= '0' && event.key <= '9') {
                press(event.key);
            } else if (event.key === 'Backspace') {
                backspace();
            } else if (event.key === 'Escape' && onCancel) {
                onCancel();
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [press, backspace, onCancel]);

    const keyClasses = cn(
        'inline-flex items-center justify-center rounded-home-lg border-2',
        'size-tap-kiosk min-w-tap-kiosk',
        'bg-home-surface border-home-border-default text-home-text-primary',
        'text-home-numeral font-bold home-tnum',
        'hover:bg-home-subtle hover:border-home-border-strong',
        'disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100',
        transitionFast,
        pressable,
        'home-focus-ring'
    );

    // `role='group'` is what makes the label stick. A bare <div> maps to `generic`, and a screen
    // reader drops the accessible name of a generic element entirely — so the keypad announced as
    // twelve unrelated buttons with nothing saying what they belonged to.
    return (
        <div
            className={cn('flex flex-col items-center gap-6', className)}
            role='group'
            aria-label={ariaLabel ?? pin.label}
        >
            {/* Progress dots — the only feedback that a digit registered. */}
            <div
                className={cn('flex items-center gap-4', error && 'animate-home-shake')}
                role='status'
                aria-live='polite'
                aria-label={format(pin.progress, { entered: value.length, length })}
            >
                {Array.from({ length }, (_, index) => (
                    <span
                        key={index}
                        aria-hidden='true'
                        className={cn(
                            'size-5 rounded-home-pill border-2',
                            transitionFast,
                            index < value.length
                                ? error
                                    ? 'bg-home-overdue-fill border-home-overdue-fill scale-110'
                                    : 'bg-home-primary-500 border-home-primary-500 scale-110'
                                : 'bg-transparent border-home-border-strong'
                        )}
                    />
                ))}
            </div>

            {/* Errors are announced, not just coloured. */}
            <p
                role='alert'
                className={cn(
                    'min-h-tap px-4 text-center text-home-body font-semibold',
                    error ? 'text-home-overdue-ink' : 'text-home-text-tertiary'
                )}
            >
                {error ?? (busy ? strings.common.checking : ' ')}
            </p>

            <div className='grid grid-cols-3 gap-4'>
                {keys.map(key => (
                    <button
                        key={key}
                        type='button'
                        onClick={() => press(key)}
                        disabled={inert || value.length >= length}
                        className={keyClasses}
                    >
                        {key}
                    </button>
                ))}

                {onCancel ? (
                    <button
                        type='button'
                        onClick={onCancel}
                        disabled={busy}
                        aria-label={pin.pickSomeoneElse}
                        className={cn(keyClasses, 'text-home-text-secondary')}
                    >
                        <Icon name='chevron-left' size={36} />
                    </button>
                ) : (
                    <span aria-hidden='true' className='size-tap-kiosk' />
                )}

                <button
                    type='button'
                    onClick={() => press('0')}
                    disabled={inert || value.length >= length}
                    className={keyClasses}
                >
                    0
                </button>

                <button
                    type='button'
                    onClick={backspace}
                    disabled={inert || value.length === 0}
                    aria-label={pin.deleteLastDigit}
                    className={cn(keyClasses, 'text-home-text-secondary')}
                >
                    <Icon name='backspace' size={36} />
                </button>
            </div>
        </div>
    );
};

import type { ReactNode } from 'react';

import { cn } from './cn';
import { helperText, pressable, transitionFast } from './styles';

/** Props for {@link Toggle}. */
export interface ToggleProps {
    /** Whether the setting is on. */
    checked: boolean;
    /** Called with what the new state should be. */
    onChange: (checked: boolean) => void;
    /**
     * What the setting is called. Required, and it is the accessible name.
     *
     * A switch with no name is a coloured rectangle: nothing about the control says which of the
     * six rows on a preferences screen it belongs to.
     */
    label: string;
    /** Draw the label for assistive tech only, when something beside it already says the word. */
    hideLabel?: boolean;
    /** What turning it on actually does. Worth a sentence on anything that sends a message. */
    description?: ReactNode;
    /** Stop the switch responding. */
    disabled?: boolean;
    className?: string;
}

/**
 * An on/off setting — a notification a member wants, a routine that runs at the weekend.
 *
 * The whole row is the target rather than the track alone, because a 30 px switch is below every
 * floor this app has and the label beside it is dead space that a thumb aims at anyway.
 *
 * There is no indeterminate state and no "off means never". A toggle here says what the household
 * asked for; whether a message is actually sent is decided on the server, which also knows about
 * quiet hours. Do not re-derive that answer next to the switch.
 */
export const Toggle = ({
    checked,
    onChange,
    label,
    hideLabel = false,
    description,
    disabled = false,
    className,
}: ToggleProps) => (
    <button
        type='button'
        role='switch'
        aria-checked={checked}
        aria-label={hideLabel ? label : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
            'flex min-h-tap w-full items-center justify-between gap-4 rounded-home-lg px-3 py-2 text-left',
            transitionFast,
            pressable,
            'home-focus-ring hover:bg-home-subtle',
            'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 disabled:hover:bg-transparent',
            className
        )}
    >
        {!hideLabel && (
            <span className='flex min-w-0 flex-col'>
                <span className='truncate font-semibold text-home-body text-home-text-primary'>
                    {label}
                </span>
                {description && <span className={cn(helperText, 'text-balance')}>{description}</span>}
            </span>
        )}

        {/* The track. `aria-hidden` because the button above it already announces the state — a
            screen reader hearing the switch twice is worse than hearing it once. */}
        <span
            aria-hidden='true'
            className={cn(
                'relative inline-flex h-7 w-12 shrink-0 items-center rounded-home-pill border-2',
                transitionFast,
                checked
                    ? 'border-home-primary-500 bg-home-primary-500'
                    : 'border-home-border-default bg-home-subtle'
            )}
        >
            <span
                className={cn(
                    'block size-5 rounded-home-pill bg-home-surface shadow-home-xs',
                    'transition-transform duration-[var(--home-duration-fast)] ease-home-out',
                    checked ? 'translate-x-5.5' : 'translate-x-0.5'
                )}
            />
        </span>
    </button>
);

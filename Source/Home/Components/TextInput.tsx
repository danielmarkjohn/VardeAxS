import type { InputHTMLAttributes } from 'react';

import { cn } from './cn';
import { Icon, type IconName } from './Icon';
import { transitionFast } from './styles';

/** Size steps for {@link TextInput}. */
export type TextInputSize = 'md' | 'lg';

/** Props for {@link TextInput}. */
export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
    /** Icon drawn inside, on the left. */
    iconLeft?: IconName;
    /** Static suffix — a unit such as `kr` or `xp`. */
    suffix?: string;
    /** Size step. Defaults to `'md'`. */
    size?: TextInputSize;
    /** Error state. */
    invalid?: boolean;
    className?: string;
}

const sizeClasses: Record<TextInputSize, string> = {
    md: 'min-h-tap px-4 text-home-body',
    lg: 'min-h-tap-child px-5 text-home-body-l',
};

/**
 * A native text input in HomeApp chrome.
 *
 * Native rather than a PrimeReact `InputText` because there is nothing here
 * PrimeReact adds — no masking, no overlay, no state a browser does not already
 * own — and a native input keeps autofill, IME, and mobile keyboard hints
 * working without a wrapper in between.
 */
export const TextInput = ({
    iconLeft,
    suffix,
    size = 'md',
    invalid = false,
    className,
    ...rest
}: TextInputProps) => (
    <div
        className={cn(
            'inline-flex w-full items-center gap-3 rounded-home-md border-2 bg-home-surface shadow-home-xs',
            transitionFast,
            'focus-within:shadow-[var(--home-ring-focus)]',
            invalid
                ? 'border-home-overdue-fill'
                : 'border-home-border-default focus-within:border-home-border-focus',
            rest.disabled && 'bg-home-subtle opacity-70 shadow-none',
            sizeClasses[size],
            className
        )}
    >
        {iconLeft && <Icon name={iconLeft} size={22} className='text-home-text-tertiary' />}
        <input
            aria-invalid={invalid || undefined}
            className='h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-home-text-primary outline-none placeholder:text-home-text-tertiary disabled:cursor-not-allowed'
            {...rest}
        />
        {suffix && (
            <span className='shrink-0 text-home-body-s font-semibold text-home-text-tertiary'>
                {suffix}
            </span>
        )}
    </div>
);

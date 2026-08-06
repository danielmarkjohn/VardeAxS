import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from './cn';
import { Icon, type IconName } from './Icon';
import { pressable, transitionFast } from './styles';

/** Visual weight of a {@link Button}. */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';

/**
 * Size of a {@link Button}.
 *
 * `child` and `kiosk` are not "bigger md" — they are the sizes at which a
 * seven-year-old and a standing adult respectively hit the target reliably. Any
 * control a child uses must be at least `child`.
 */
export type ButtonSize = 'sm' | 'md' | 'lg' | 'child' | 'kiosk';

/** Props for {@link Button}. */
export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'size'> {
    /** Visual weight. Defaults to `'secondary'`. */
    variant?: ButtonVariant;
    /** Target size. Defaults to `'md'`. */
    size?: ButtonSize;
    /** Show a spinner and disable the button. */
    loading?: boolean;
    /** Icon before the label. */
    iconLeft?: IconName;
    /** Icon after the label. */
    iconRight?: IconName;
    /** Stretch to the container's width. */
    block?: boolean;
    /** Fully rounded rather than the default chunky radius. */
    pill?: boolean;
    children?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
    primary:
        'bg-home-primary-500 border-home-primary-500 text-home-primary-on shadow-home-sm hover:bg-home-primary-600 hover:border-home-primary-600',
    secondary:
        'bg-home-surface border-home-border-default text-home-text-primary shadow-home-xs hover:bg-home-subtle hover:border-home-border-strong',
    ghost:
        'bg-transparent border-transparent text-home-primary-700 hover:bg-home-primary-50',
    danger:
        'bg-home-overdue-fill border-home-overdue-fill text-home-text-inverse shadow-home-sm hover:brightness-110',
    success:
        'bg-home-done-fill border-home-done-fill text-home-text-inverse shadow-home-sm hover:brightness-110',
};

const sizeClasses: Record<ButtonSize, string> = {
    sm: 'min-h-tap px-4 gap-2 text-home-body-s',
    md: 'min-h-tap px-5 gap-2.5 text-home-body',
    lg: 'min-h-tap-child px-6 gap-3 text-home-body-l',
    child: 'min-h-tap-child px-7 gap-3 text-home-title-s',
    kiosk: 'min-h-tap-kiosk px-9 gap-4 text-home-title-m',
};

const iconSizes: Record<ButtonSize, number> = {
    sm: 20,
    md: 22,
    lg: 26,
    child: 30,
    kiosk: 38,
};

/**
 * The general-purpose HomeApp button.
 *
 * Note the 44 px floor on even the smallest size: HomeApp has no "compact"
 * button, because there is no surface in this app where a control is allowed to
 * be hard to hit. Density is bought with layout, never with target size.
 */
export const Button = ({
    variant = 'secondary',
    size = 'md',
    loading = false,
    iconLeft,
    iconRight,
    block = false,
    pill = false,
    children,
    className,
    disabled,
    type,
    ...rest
}: ButtonProps) => (
    <button
        type={type ?? 'button'}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
            'inline-flex items-center justify-center border-2 font-semibold whitespace-nowrap py-2',
            pill ? 'rounded-home-pill' : 'rounded-home-lg',
            block && 'w-full',
            transitionFast,
            pressable,
            'home-focus-ring',
            'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 disabled:active:brightness-100',
            variantClasses[variant],
            sizeClasses[size],
            className
        )}
        {...rest}
    >
        {loading ? (
            <svg
                className='animate-spin shrink-0'
                width={iconSizes[size]}
                height={iconSizes[size]}
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2.5'
                strokeLinecap='round'
                aria-hidden='true'
            >
                <circle cx='12' cy='12' r='9' strokeOpacity='0.25' />
                <path d='M12 3a9 9 0 0 1 9 9' />
            </svg>
        ) : (
            iconLeft && <Icon name={iconLeft} size={iconSizes[size]} />
        )}
        {children !== undefined && children !== null && <span>{children}</span>}
        {iconRight && !loading && <Icon name={iconRight} size={iconSizes[size]} />}
    </button>
);

/** Props for {@link IconButton}. */
export interface IconButtonProps extends Omit<ButtonProps, 'iconLeft' | 'iconRight' | 'children'> {
    /** The icon to draw. */
    icon: IconName;
    /** Required — an icon-only control has no visible name. */
    label: string;
}

/** A square, icon-only button. The label is mandatory and becomes `aria-label`. */
export const IconButton = ({ icon, label, size = 'md', className, ...rest }: IconButtonProps) => (
    <Button
        {...rest}
        size={size}
        aria-label={label}
        title={label}
        className={cn('px-0 aspect-square', className)}
        iconLeft={icon}
    />
);

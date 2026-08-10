import type { ReactNode } from 'react';

import { cn } from './cn';
import { Icon, type IconName } from './Icon';

/**
 * What a {@link Chip} is saying.
 *
 * The names are the status token families, not colours, so a chip picks its meaning and inherits
 * whatever the light and dark palettes decide that meaning looks like.
 */
export type ChipTone = 'neutral' | 'primary' | 'done' | 'due' | 'overdue' | 'locked' | 'coin';

/** Density of a {@link Chip}. */
export type ChipSize = 'sm' | 'md';

/** Props for {@link Chip}. */
export interface ChipProps {
    /** The word or two inside. Comes from `strings`, never a literal. */
    children: ReactNode;
    /** What it is saying. Defaults to `'neutral'`. */
    tone?: ChipTone;
    /** Optional mark before the text — the redundant channel that keeps the tone colour-blind-safe. */
    icon?: IconName;
    /** Density. Defaults to `'md'`. */
    size?: ChipSize;
    className?: string;
}

const toneClasses: Record<ChipTone, string> = {
    neutral: 'bg-home-subtle text-home-text-secondary border-home-border-subtle',
    primary: 'bg-home-primary-50 text-home-primary-700 border-home-primary-200',
    done: 'bg-home-done-soft text-home-done-ink border-home-done-border',
    due: 'bg-home-due-soft text-home-due-ink border-home-due-border',
    overdue: 'bg-home-overdue-soft text-home-overdue-ink border-home-overdue-border',
    locked: 'bg-home-locked-soft text-home-locked-ink border-home-locked-border',
    coin: 'bg-home-coin-soft text-home-coin-ink border-home-coin-fill',
};

const sizeClasses: Record<ChipSize, string> = {
    sm: 'h-6 gap-1 px-2 text-home-caption',
    md: 'h-7 gap-1.5 px-2.5 text-home-body-s',
};

const iconSizes: Record<ChipSize, number> = {
    sm: 14,
    md: 16,
};

/**
 * A small, non-interactive label: a dish tag, a list's shape, how a step recurs.
 *
 * Deliberately **not** a control, and deliberately below the 44 px tap floor — the floor applies to
 * things a finger has to hit, and a chip is a thing a reader has to see. A chip that is sometimes
 * tappable is two components wearing one name: when the household needs a tappable one, that is
 * `<Button pill size='sm'>`, which is a real target and already carries `pressable`.
 */
export const Chip = ({ children, tone = 'neutral', icon, size = 'md', className }: ChipProps) => (
    <span
        className={cn(
            'inline-flex items-center rounded-home-pill border font-semibold whitespace-nowrap',
            toneClasses[tone],
            sizeClasses[size],
            className
        )}
    >
        {icon && <Icon name={icon} size={iconSizes[size]} />}
        {children}
    </span>
);

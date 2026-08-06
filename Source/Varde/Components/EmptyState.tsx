import type { ReactNode } from 'react';

import { cn } from './cn';
import { Icon, type IconName } from './Icon';

/** Vertical density for {@link EmptyState}. */
export type EmptyStateSize = 'sm' | 'md' | 'lg';

/** The mood an empty state is in. */
export type EmptyStateTone = 'neutral' | 'celebrate' | 'locked';

/** Props for {@link EmptyState}. */
export interface EmptyStateProps {
    /** The mark at the top. */
    icon?: IconName;
    /** One short line. On a child surface, keep it under six words. */
    title: ReactNode;
    /** Supporting sentence. Optional — often the title is enough. */
    description?: ReactNode;
    /** Call to action, usually a `<Button>`. */
    action?: ReactNode;
    /** Mood. Defaults to `'neutral'`. */
    tone?: EmptyStateTone;
    /** Density. Defaults to `'md'`. */
    size?: EmptyStateSize;
    className?: string;
}

const sizeClasses: Record<EmptyStateSize, string> = {
    sm: 'py-8 gap-3',
    md: 'py-12 gap-4',
    lg: 'py-20 gap-5',
};

const iconSizes: Record<EmptyStateSize, number> = {
    sm: 40,
    md: 56,
    lg: 80,
};

const titleSizes: Record<EmptyStateSize, string> = {
    sm: 'text-home-body-l',
    md: 'text-home-title-s',
    lg: 'text-home-title-m',
};

const toneClasses: Record<EmptyStateTone, string> = {
    neutral: 'text-home-text-tertiary',
    celebrate: 'text-home-done-fill',
    locked: 'text-home-locked-ink',
};

/**
 * The "there is nothing here" surface.
 *
 * `'celebrate'` is the important one and is not decoration: an empty chore board
 * at 17:00 means the child has finished everything, which is the single best
 * outcome the app has. Rendering that as a grey "no items" would throw away the
 * best moment of the day.
 */
export const EmptyState = ({
    icon,
    title,
    description,
    action,
    tone = 'neutral',
    size = 'md',
    className,
}: EmptyStateProps) => (
    <div className={cn('flex flex-col items-center px-6 text-center', sizeClasses[size], className)}>
        {icon && (
            <Icon
                name={icon}
                size={iconSizes[size]}
                strokeWidth={2.2}
                className={toneClasses[tone]}
            />
        )}
        <p className={cn('font-bold text-home-text-primary', titleSizes[size])}>{title}</p>
        {description && (
            <p className='max-w-[34rem] text-home-body text-home-text-secondary'>{description}</p>
        )}
        {action && <div className='mt-2'>{action}</div>}
    </div>
);

import type { ReactNode } from 'react';

import strings from 'Strings';

import { cn } from './cn';
import { IconButton } from './Button';

/** Emphasis of the page title. */
export type PageHeaderSize = 'md' | 'lg' | 'kiosk';

/** Props for {@link PageHeader}. */
export interface PageHeaderProps {
    /** The page title. */
    title: ReactNode;
    /** One supporting line under it. */
    subtitle?: ReactNode;
    /** Something visual to the left of the title — an `<Avatar>`, a `<LevelBadge>`. */
    leading?: ReactNode;
    /** Right-aligned actions, usually `<Button>`s. */
    actions?: ReactNode;
    /** Renders a back control before everything else. */
    onBack?: () => void;
    /** Accessible name for the back control. Defaults to `strings.common.back`. */
    backLabel?: string;
    /** Title size. Defaults to `'md'`. */
    size?: PageHeaderSize;
    className?: string;
}

/*
 * ⚠ `kiosk` is NOT `--text-home-hero`, and it was until the wall tablet was
 * looked at. `hero` is 4.5rem with `line-height: 1` — a token for a level number
 * and a clock, neither of which can wrap. A page title can, and at the kiosk
 * root it set the `h1` at 90px: the same size as the sentence underneath it, so
 * the two competed instead of one introducing the other. A screen worked around
 * that by asking for `size='md'` on a kiosk, which reads backwards and is the
 * kind of workaround that outlives the reason for it.
 */
const titleSizes: Record<PageHeaderSize, string> = {
    md: 'text-home-title-l',
    lg: 'text-home-display',
    kiosk: 'text-home-display-l',
};

const subtitleSizes: Record<PageHeaderSize, string> = {
    md: 'text-home-body',
    lg: 'text-home-body-l',
    kiosk: 'text-home-title-s',
};

/** The standard page header: optional back, optional leading visual, title, actions. */
export const PageHeader = ({
    title,
    subtitle,
    leading,
    actions,
    onBack,
    backLabel,
    size = 'md',
    className,
}: PageHeaderProps) => (
    <header
        className={cn(
            'flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between',
            className
        )}
    >
        <div className='flex min-w-0 items-center gap-4'>
            {onBack && (
                <IconButton
                    icon='chevron-left'
                    label={backLabel ?? strings.common.back}
                    variant='ghost'
                    size={size === 'kiosk' ? 'kiosk' : 'lg'}
                    onClick={onBack}
                />
            )}
            {leading}
            <div className='min-w-0'>
                <h1 className={cn('font-bold text-home-text-primary', titleSizes[size])}>{title}</h1>
                {subtitle && (
                    <p className={cn('mt-1 text-home-text-secondary', subtitleSizes[size])}>
                        {subtitle}
                    </p>
                )}
            </div>
        </div>

        {actions && <div className='flex shrink-0 flex-wrap items-center gap-3'>{actions}</div>}
    </header>
);

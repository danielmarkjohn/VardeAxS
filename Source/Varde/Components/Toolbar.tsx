import type { ReactNode } from 'react';

import { cn } from './cn';

/** Where a {@link Toolbar} sits in the page. */
export type ToolbarPlacement =
    /** Flows with content. */
    | 'inline'
    /** Sticks to the top of the scroll container — filters over a long list. */
    | 'top'
    /** Sticks to the bottom — the primary action on a phone form. */
    | 'bottom';

/** Props for {@link Toolbar}. */
export interface ToolbarProps {
    /** Left-aligned content — filters, counts, a title. */
    children?: ReactNode;
    /** Right-aligned content — actions. Wraps under `children` on narrow screens. */
    actions?: ReactNode;
    /** Placement. Defaults to `'inline'`. */
    placement?: ToolbarPlacement;
    /** Draw the surface fill and border. Defaults to `true`. */
    filled?: boolean;
    /** Accessible name — set it when the page has more than one toolbar. */
    ariaLabel?: string;
    className?: string;
}

const placementClasses: Record<ToolbarPlacement, string> = {
    inline: 'rounded-home-lg border',
    top: 'sticky top-0 z-20 -mx-4 px-4 border-b backdrop-blur-sm sm:mx-0 sm:rounded-home-lg sm:border',
    bottom: 'sticky bottom-0 z-20 -mx-4 px-4 border-t backdrop-blur-sm sm:mx-0 sm:rounded-home-lg sm:border',
};

/**
 * A row of controls above or below a working surface.
 *
 * `'bottom'` is the one that matters on a phone: a parent filling in a chore
 * definition on a handset needs "Save" reachable with a thumb without scrolling
 * back to the end of a form, and a sticky footer is the only way to guarantee
 * that on a keyboard-shrunken viewport.
 */
export const Toolbar = ({
    children,
    actions,
    placement = 'inline',
    filled = true,
    ariaLabel,
    className,
}: ToolbarProps) => (
    <div
        role='toolbar'
        aria-label={ariaLabel}
        aria-orientation='horizontal'
        className={cn(
            'flex flex-wrap items-center justify-between gap-3 px-4 py-3',
            filled ? 'bg-home-surface/95 border-home-border-subtle' : 'border-transparent',
            placementClasses[placement],
            className
        )}
    >
        <div className='flex min-w-0 flex-wrap items-center gap-3'>{children}</div>
        {actions && <div className='flex shrink-0 flex-wrap items-center gap-3'>{actions}</div>}
    </div>
);

import type { ReactNode } from 'react';

import { cn } from './cn';

/**
 * Which page layout to draw.
 *
 * ⚠ **`kiosk` and `wall` are both the wall tablet, and picking the wrong one is the defect this
 * union has already produced twice.** Width and scrolling used to be welded together: the only
 * full-width variant was also the only one that refused to scroll, so both shells — which cannot
 * refuse to scroll, because a week grid is longer than one screen — had to take `phone` and inherit
 * its `38rem`. Against the kiosk's 20px root that is 760 CSS px at any viewport, which is what
 * overlapped the week grids and clipped the parent tables. `wall` is that variant split in two.
 */
export type PageShellVariant =
    /** Phone / small tablet, held. Scrolls. */
    | 'phone'
    /**
     * The always-on board, and only the board. Fills the viewport, **does not scroll**, drifts.
     *
     * Nothing that can be longer than one screen belongs here — a page that overflows this is
     * silently cut off at the bottom rather than scrolled, which on a wall tablet means the content
     * does not exist. A page inside `HouseShell` or `AppShell` wants `'wall'`.
     */
    | 'kiosk'
    /**
     * A page on the wall tablet: the kiosk's full width and gutters, and it scrolls.
     *
     * Everything under `/house/*` and `/parent/*` on a kiosk surface. Same room, same reading
     * distance and same type scale as `'kiosk'` — the one thing it does differently is the one
     * thing the board must not do.
     */
    | 'wall'
    /** Parent admin on a desktop. Wider, denser, scrolls. */
    | 'desktop';

/** Props for {@link PageShell}. */
export interface PageShellProps {
    /** Surface variant. Defaults to `'phone'`. */
    variant?: PageShellVariant;
    /** Overrides the inner column's max width. */
    maxWidth?: string;
    /** Classes for the inner column — override the default `gap-5`. */
    contentClassName?: string;
    /**
     * Enable the slow burn-in drift. Only meaningful on `'kiosk'`, and only when
     * the board really is always-on. See UX.md → Kiosk mode.
     */
    drift?: boolean;
    children: ReactNode;
    className?: string;
}

const variantClasses: Record<PageShellVariant, string> = {
    phone: 'flex-1 overflow-y-auto px-4 py-5',
    // Fills the space the shell gives it rather than claiming `100dvh` outright:
    // `#root` already carries the safe-area padding, so a viewport-height page
    // would overflow by exactly the notch on a cased wall tablet.
    kiosk: 'flex min-h-0 flex-1 flex-col overflow-hidden p-kiosk-gutter',
    // `kiosk` minus the two things that make it a board: it scrolls, and it does
    // not stretch its column to fill the height.
    wall: 'flex-1 overflow-y-auto p-kiosk-gutter',
    desktop: 'flex-1 overflow-y-auto px-8 py-7',
};

const contentWidths: Record<PageShellVariant, string> = {
    phone: '38rem',
    kiosk: '100%',
    // The same `100%` as the board, and for the same reason: the type scale is
    // already 25% larger here, so a rem-expressed cap shrinks in real terms
    // exactly when the content needs more room. Line length on the wall tablet
    // is bounded by the room, not by this.
    wall: '100%',
    desktop: '72rem',
};

/**
 * The page chrome every screen sits in.
 *
 * The four variants are genuinely different layouts rather than breakpoints: a
 * kiosk board must never scroll (nobody standing at a fridge is going to
 * discover content below the fold), while a phone board must, and a desktop
 * admin page wants width the other two would waste.
 *
 * Two knobs, not one — width and scrolling. They were one for a while and the
 * cost is written on {@link PageShellVariant}.
 */
export const PageShell = ({
    variant = 'phone',
    maxWidth,
    contentClassName,
    drift = false,
    children,
    className,
}: PageShellProps) => (
    <div
        className={cn('bg-home-canvas text-home-text-primary', variantClasses[variant], className)}
    >
        <div
            className={cn(
                'mx-auto flex w-full flex-col',
                variant === 'kiosk' && 'min-h-0 flex-1',
                drift && variant === 'kiosk' && 'home-kiosk-drift',
                contentClassName ?? 'gap-5'
            )}
            style={{ maxWidth: maxWidth ?? contentWidths[variant] }}
        >
            {children}
        </div>
    </div>
);

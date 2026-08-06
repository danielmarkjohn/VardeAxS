import type { ReactNode } from 'react';

import { cn } from './cn';

/** Which surface a page is being drawn on. */
export type PageShellVariant =
    /** Phone / small tablet, held. Scrolls. */
    | 'phone'
    /** Wall-mounted kiosk. Fills the viewport, does not scroll, drifts. */
    | 'kiosk'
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
    desktop: 'flex-1 overflow-y-auto px-8 py-7',
};

const contentWidths: Record<PageShellVariant, string> = {
    phone: '38rem',
    kiosk: '100%',
    desktop: '72rem',
};

/**
 * The page chrome every screen sits in.
 *
 * The three variants are genuinely different layouts rather than breakpoints:
 * a kiosk board must never scroll (nobody standing at a fridge is going to
 * discover content below the fold), while a phone board must, and a desktop
 * admin page wants width the other two would waste.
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

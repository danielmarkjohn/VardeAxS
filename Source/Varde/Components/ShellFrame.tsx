import type { ReactNode } from 'react';

import type { PageShellVariant } from './PageShell';
import { cn } from './cn';

/**
 * How a shell draws its navigation.
 *
 * ⚠ **This is a layout decision, not a device one, and the two must not be collapsed.** `'band'` is
 * the wrapping row of pills every held or wall-mounted surface uses; `'sidebar'` is the fixed left
 * column a computer gets. A shell picks between them with {@link shellNavLayoutFor} rather than
 * testing the variant itself, so there is one place that decides and one place to change.
 */
export type ShellNavLayout = 'band' | 'sidebar';

/**
 * Which navigation layout a surface gets.
 *
 * Only `'desktop'` earns the sidebar. A phone has no room for one; the wall tablet must not have one,
 * because its whole screen is the household's board and a permanent column of links down the side of
 * it is chrome nobody standing in a kitchen is reading. Both of those keep the band.
 *
 * @param variant The surface being drawn.
 * @returns Which navigation layout to use.
 */
export const shellNavLayoutFor = (variant: PageShellVariant): ShellNavLayout =>
    variant === 'desktop' ? 'sidebar' : 'band';

/**
 * The classes for one navigation link.
 *
 * Both shells drew their own byte-identical copy of this before the sidebar existed, which meant the
 * household's two halves could drift apart one edit at a time. Decision D13 keeps the shells' *routing*
 * independent — `parentPathTo` and `housePathTo` stay separate on purpose — but a household learns one
 * shape, so the chrome is deliberately shared.
 *
 * @param isActive Whether this link is the screen being shown.
 * @param layout Which navigation layout the link sits in.
 * @returns The class string.
 */
export const shellNavLinkClasses = (isActive: boolean, layout: ShellNavLayout): string =>
    cn(
        // `relative` is load-bearing for the household shell's inbox badge and harmless for the
        // parent's, so it is kept here rather than left to whichever shell remembered it.
        'relative inline-flex min-h-tap items-center gap-2 border-2 no-underline',
        'text-home-body-s font-semibold',
        'transition-[background-color,border-color,color] duration-[var(--home-duration-fast)] ease-home-out',
        'home-focus-ring',
        // A pill sits in a row and is sized by its label; a sidebar row fills the column and lines its
        // labels up, so the icons form a readable edge instead of stepping in and out.
        layout === 'sidebar'
            ? 'w-full justify-start rounded-home-lg px-3'
            : 'rounded-home-pill px-4',
        isActive
            ? 'border-home-primary-500 bg-home-primary-50 text-home-primary-700'
            : 'border-home-border-default bg-home-surface text-home-text-secondary hover:bg-home-subtle'
    );

/** Props for {@link ShellFrame}. */
export interface ShellFrameProps {
    /** The surface being drawn. */
    variant: PageShellVariant;
    /** What the navigation region is called, for a screen reader. */
    navLabel: string;
    /** The navigation links, already built by the shell that owns them. */
    navigation: ReactNode;
    /** The device settings control, drawn beside the navigation. */
    settings: ReactNode;
    /** The shell's own content region. */
    children: ReactNode;
}

/**
 * The chrome around a shell: navigation, the device settings control, and the content beside them.
 *
 * ⚠ **This owns the arrangement and nothing else.** It never builds a link, never knows a route and
 * never reads the current location — the shell that mounts it does all of that and hands the finished
 * links in. That division is what lets one frame serve both shells without touching the thing
 * [D13](../../Planning/Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md) separates,
 * which is where each half's paths come from.
 *
 * The sidebar is `sticky` rather than fixed so it scrolls with a short page and then stays put on a
 * long one, and `self-start` keeps it the height of its own content instead of stretching down beside
 * a tall screen and drawing a border the length of it.
 */
export const ShellFrame = ({
    variant,
    navLabel,
    navigation,
    settings,
    children,
}: ShellFrameProps) => {
    if (shellNavLayoutFor(variant) === 'sidebar') {
        return (
            <div className='flex flex-1 items-start gap-6'>
                <div className='sticky top-0 flex w-56 shrink-0 flex-col gap-3 self-start'>
                    <nav aria-label={navLabel} className='flex flex-col gap-1.5'>
                        {navigation}
                    </nav>

                    {/* `items-start`, or the column stretches a round icon button to the full width
                        of the sidebar and it draws as a circle the size of the navigation. */}
                    <div className='flex items-start'>{settings}</div>
                </div>

                <div className='flex min-w-0 flex-1 flex-col gap-5'>{children}</div>
            </div>
        );
    }

    return (
        <>
            {/* The same band in both shells, and the same reason. A household learns one shape: nav on
                the left, the device's own settings behind one control on the right. */}
            <div className='flex items-center gap-3'>
                <nav
                    aria-label={navLabel}
                    className='flex min-w-0 flex-1 flex-wrap items-center gap-2'
                >
                    {navigation}
                </nav>

                {settings}
            </div>

            {children}
        </>
    );
};

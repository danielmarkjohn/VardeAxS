import type { Ref, ReactNode } from 'react';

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
     * The always-on board, and only the board. Exactly the viewport, **the page never scrolls**,
     * drifts. A page inside `HouseShell` or `AppShell` wants `'wall'`.
     *
     * ⚠ **This used to say the box was "silently cut off at the bottom rather than scrolled", and
     * both halves of that were wrong.** It was not cut off: it grew, `#root` grew with it, and the
     * DOCUMENT scrolled — so the real failure was never a lost card, it was the reward half of the
     * board sliding off the top while the child worked down the list. And it must not be cut off
     * either, which is the second correction: content that will not fit now scrolls **inside** this
     * box. `restingState` reasoned carefully from the clipping sentence and was right about where
     * the danger lay and wrong about what the danger was.
     *
     * So the promise this variant actually keeps is narrower than "does not scroll" and stronger
     * than what it kept before: **the page is exactly the viewport and never grows.** What is inside
     * it stays inside it, and a screen that cannot fit degrades to scrolling rather than to
     * disappearing. Nothing that can be longer than one screen still *belongs* here — that part
     * stands, because a wall tablet's reader will not discover a scroll — but a screen that
     * overflows it anyway loses nothing.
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
     * A ref onto the inner column, for a page that has to know how much room it was given.
     *
     * ⚠ **This is the only honest way to ask that question, and the obvious alternatives are both
     * wrong.** The viewport is not the answer — the household door is drawn above this shell, so a
     * rule reading `innerHeight` has to subtract a number it does not own, which is the mistake a
     * `max-height` here made before, off by exactly the door's height. And `'kiosk'` is not the
     * answer either: the surface says which room the device is in, never how many pixels it has.
     * The column measures itself, so nothing else has to be known or kept in step.
     */
    contentRef?: Ref<HTMLDivElement>;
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
    // ⚠ `contain-size` is what makes the no-scroll promise true, and this
    // variant shipped without it. `flex-1` fills the space the parent gives, and
    // the parent gave whatever the content asked for: `#root` is `min-height:
    // 100dvh` with an AUTO height, so its used height is the content height of
    // what is inside it. A tall board grew `#root`, every `flex-1` between them
    // dutifully filled the new height, and the DOCUMENT scrolled instead.
    // Measured on the child's board at 1280x800: `#root` 3199 px against an
    // 800 px viewport, this shell 3069 px, and the board's own
    // `overflow-y-auto` card region 2504 px tall holding 2504 px of cards —
    // never scrolling once, because there was nothing to scroll it within.
    //
    // That is why nobody caught it by looking: nothing was ever clipped and no
    // content was lost. The failure was that the header — the level, the money,
    // the experience bar, the whole reward half of the screen — scrolled away
    // with the work.
    //
    // Size containment is the exact statement of the missing rule: *this box
    // does not tell its ancestors how tall it wants to be.* `#root` then falls
    // back to its `min-height`, and the flex chain — which was already correct
    // at every single level — resolves against the viewport.
    //
    // ⚠ A `max-height` here is the obvious fix and it is wrong, which is worth
    // recording because it measures almost right. `max-h-[100dvh]` caps THIS
    // box at the viewport, but this box is not the only thing in the viewport:
    // the household door is a sibling above it. Measured with the cap in place,
    // the document still scrolled by 930 against 800 — 130 px, exactly the
    // door's height — and the bottom of the board sat under the fold. The cap
    // also has to subtract the safe-area insets by hand, because they live on
    // `#root` and sit outside this box. Containment needs neither correction:
    // it does not care what else is on the screen or what padding is around it.
    //
    // ⚠ `overflow-y-auto` rather than the `overflow-hidden` this variant used to
    // carry, and that pairing is the whole degradation story. While the box grew,
    // `overflow-hidden` never fired and clipped nothing. Bounded, it fires — and
    // measured at 1024x600, a real cheap-tablet size, it clipped the board's
    // controls and left the child looking at a header, a footer and **no chores
    // at all**. Scrolling inside a box that is exactly the viewport keeps the
    // fix and drops the new failure: the document still never scrolls, and a
    // screen too small for its content loses nothing.
    //
    // The two do not fight at the size that matters. At 1280x800 the board's
    // content is 610 px in a 610 px box, so this scrolls nowhere and the board's
    // own card region does all the scrolling, which is what should happen.
    //
    // ── Why this is the one variant whose vertical gutter is not the gutter ──
    //
    // `px-kiosk-gutter` and a smaller `py`, where `'wall'` below keeps the full
    // `p-kiosk-gutter`. The two gutters answer different questions and only
    // looked like one answer while this variant could quietly overflow. The
    // horizontal one is about the case and the reading distance and is the same
    // on both. The vertical one is page padding — and on the only surface that
    // cannot scroll, page padding is not whitespace, it is content the room
    // never sees. 50 px top and bottom is 12.5 % of an 800 px wall tablet, and
    // the household door above this shell already contributes a full gutter of
    // its own, so the board was paying for that margin twice.
    //
    // Worth 52 px, measured, and the board needs every one of them: see the
    // vertical budget written out in `BoardView`.
    kiosk: 'flex min-h-0 flex-1 flex-col overflow-y-auto contain-size px-kiosk-gutter py-6',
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
    contentRef,
    drift = false,
    children,
    className,
}: PageShellProps) => (
    <div
        className={cn('bg-home-canvas text-home-text-primary', variantClasses[variant], className)}
    >
        <div
            ref={contentRef}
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

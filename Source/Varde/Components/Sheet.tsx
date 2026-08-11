import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';

import strings from 'Strings';

import { IconButton } from './Button';
import { cn } from './cn';
import {
    canRestoreFocus,
    focusOrigin,
    focusablesWithin,
    isTopmostPanel,
    popPanel,
    pushPanel,
    wrapIndex,
} from './focusTrap';

/** Which edge a {@link Sheet} is anchored to. */
export type SheetSide = 'bottom' | 'right' | 'left';

/** Props for {@link Sheet}. */
export interface SheetProps {
    /** Whether the sheet is open. Unmounted entirely when closed. */
    open: boolean;
    /** Called on scrim click, close button, or Escape. */
    onClose: () => void;
    /** Sheet title — becomes the dialog's accessible name. */
    title: string;
    /** One supporting line under the title. */
    subtitle?: string;
    /** Anchor edge. Defaults to `'bottom'` (phone-first). */
    side?: SheetSide;
    /** Pinned footer — typically the primary action. */
    footer?: ReactNode;
    /** Hide the close button. Only for sheets with an unmissable footer action. */
    hideClose?: boolean;
    children?: ReactNode;
    className?: string;
}

const panelClasses: Record<SheetSide, string> = {
    bottom: 'w-full max-h-[92dvh] rounded-t-home-2xl border-t',
    right: 'h-full w-[min(30rem,92vw)] rounded-l-home-2xl border-l',
    left: 'h-full w-[min(30rem,92vw)] rounded-r-home-2xl border-r',
};

const containerClasses: Record<SheetSide, string> = {
    bottom: 'items-end justify-center',
    right: 'items-stretch justify-end',
    left: 'items-stretch justify-start',
};

const enterClasses: Record<SheetSide, string> = {
    bottom: 'animate-home-slide-up',
    right: 'animate-home-fade-in',
    left: 'animate-home-fade-in',
};

/**
 * A modal panel that slides in from an edge.
 *
 * Bottom-anchored by default because Varde is phone-first and the bottom of a
 * handset is the only part of the screen a thumb reaches without regripping. On
 * a desktop the same component is anchored right and reads as a drawer, so
 * parent admin flows do not need a second implementation.
 *
 * A `<Sheet>` is used instead of a PrimeReact `Dialog` wherever WE own the
 * markup; the `Dialog` slots in `homePtPreset` cover the ones Cratis renders
 * (`CommandDialog`), and the two are visually aligned on purpose.
 *
 * It is a real modal to the keyboard as well as to the eye: focus moves in on
 * open, Tab and Shift+Tab cycle within it, Escape closes it, and closing hands
 * focus back to the control that opened it. With two layers open only the top
 * one answers a key. The mechanics live in `focusTrap.ts`, which also records
 * why this is hand-rolled rather than `inert`.
 */
export const Sheet = ({
    open,
    onClose,
    title,
    subtitle,
    side = 'bottom',
    footer,
    hideClose = false,
    children,
    className,
}: SheetProps) => {
    const titleId = useId();
    const panelRef = useRef<HTMLDivElement>(null);
    const openerRef = useRef<HTMLElement | undefined>(undefined);
    const onCloseRef = useRef(onClose);

    // Held in a ref so the effect below can depend on `open` alone. Most callers pass an inline
    // arrow, so `onClose` is a fresh identity on every render of the page above — and an effect
    // depending on it tears down and re-runs on each one, which would re-focus the panel out from
    // under whatever the member was typing in.
    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    /*
     * While the sheet is closed, keep note of where focus is: that is the control that will open
     * it, and the control that has to get focus back when it closes.
     *
     * ⚠ Reading `document.activeElement` at open time instead does not work, and the two sheets
     * that would break are `AddTaskSheet` and `StartListSheet`. Their first field carries
     * `autoFocus`, and React honours that while committing the child — which is *before* any effect
     * of the parent runs. By then the answer is the field itself, and restoring focus to a field
     * that is about to unmount restores nothing. A layout effect's cleanup runs in the mutation
     * phase, before that commit, so unhooking the listener here is early enough to miss it.
     */
    useLayoutEffect(() => {
        if (open) return;

        const remember = () => {
            const active = document.activeElement;
            if (active instanceof HTMLElement) openerRef.current = active;
        };

        remember();
        document.addEventListener('focusin', remember);

        return () => document.removeEventListener('focusin', remember);
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const panel = panelRef.current;
        if (!panel) return;

        const opener = openerRef.current;
        pushPanel(panel);

        // Move focus into the panel so a keyboard user is not left behind on the
        // page underneath, and so a screen reader announces the sheet's name.
        // Unless a field asked for it first — then leave it where the sheet wanted it.
        if (focusOrigin(panel, document.activeElement) !== 'inside') panel.focus();

        const onKeyDown = (event: KeyboardEvent) => {
            // A control that has already dealt with the key — a `Select` closing its own overlay on
            // Escape — has said so, and the sheet must not act on it a second time.
            if (event.defaultPrevented) return;
            if (!isTopmostPanel(panel)) return;

            if (event.key === 'Escape') {
                onCloseRef.current();
                return;
            }

            if (event.key !== 'Tab') return;

            const active = document.activeElement;
            if (focusOrigin(panel, active) === 'elsewhere') return;

            const focusables = focusablesWithin(panel);
            if (focusables.length === 0) {
                // A sheet with nothing to tab to still must not let Tab walk into the page behind.
                event.preventDefault();
                panel.focus();
                return;
            }

            const activeIndex =
                active instanceof HTMLElement ? focusables.indexOf(active) : -1;
            const landing = wrapIndex(focusables.length, activeIndex, event.shiftKey);
            if (landing === undefined) return;

            event.preventDefault();
            focusables[landing].focus();
        };

        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            popPanel(panel);
            if (canRestoreFocus(opener)) opener.focus();
        };
    }, [open]);

    if (!open) return null;

    return (
        <div className={cn('fixed inset-0 z-40 flex', containerClasses[side])}>
            <div
                aria-hidden='true'
                onClick={onClose}
                className='absolute inset-0 bg-home-scrim backdrop-blur-sm animate-home-fade-in'
            />

            <div
                ref={panelRef}
                role='dialog'
                aria-modal='true'
                aria-labelledby={titleId}
                tabIndex={-1}
                className={cn(
                    'relative flex flex-col bg-home-surface border-home-border-default shadow-home-xl outline-none',
                    panelClasses[side],
                    enterClasses[side],
                    className
                )}
            >
                {/* Grab handle — the affordance that says "this can be dragged away". */}
                {side === 'bottom' && (
                    <span
                        aria-hidden='true'
                        className='mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-home-pill bg-home-muted'
                    />
                )}

                <header className='flex shrink-0 items-start justify-between gap-4 px-6 py-5'>
                    <div className='min-w-0'>
                        <h2 id={titleId} className='text-home-title-s font-bold text-home-text-primary'>
                            {title}
                        </h2>
                        {subtitle && (
                            <p className='mt-1 text-home-body-s text-home-text-secondary'>{subtitle}</p>
                        )}
                    </div>
                    {!hideClose && (
                        <IconButton icon='x' label={strings.common.close} variant='ghost' size='md' onClick={onClose} />
                    )}
                </header>

                <div className='min-h-0 flex-1 overflow-y-auto px-6 pb-6'>{children}</div>

                {footer && (
                    <footer className='shrink-0 border-t border-home-border-subtle px-6 py-4'>
                        {footer}
                    </footer>
                )}
            </div>
        </div>
    );
};

/** `Drawer` is an alias for {@link Sheet} — same component, side-anchored naming. */
export const Drawer = Sheet;

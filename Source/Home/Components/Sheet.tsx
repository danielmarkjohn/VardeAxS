import { useEffect, useId, useRef, type ReactNode } from 'react';

import strings from 'Strings';

import { IconButton } from './Button';
import { cn } from './cn';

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
 * Bottom-anchored by default because HomeApp is phone-first and the bottom of a
 * handset is the only part of the screen a thumb reaches without regripping. On
 * a desktop the same component is anchored right and reads as a drawer, so
 * parent admin flows do not need a second implementation.
 *
 * A `<Sheet>` is used instead of a PrimeReact `Dialog` wherever WE own the
 * markup; the `Dialog` slots in `homePtPreset` cover the ones Cratis renders
 * (`CommandDialog`), and the two are visually aligned on purpose.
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

    useEffect(() => {
        if (!open) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };

        document.addEventListener('keydown', onKeyDown);

        // Move focus into the panel so a keyboard user is not left behind on the
        // page underneath, and so a screen reader announces the sheet's name.
        panelRef.current?.focus();

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [open, onClose]);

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

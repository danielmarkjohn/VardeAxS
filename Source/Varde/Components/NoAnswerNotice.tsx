import type { ReactNode } from 'react';

import strings from 'Strings';

import { Button, type ButtonSize } from './Button';
import { cn } from './cn';

/** Props for {@link NoAnswerNotice}. */
export interface NoAnswerNoticeProps {
    /**
     * What to say instead of `common.noAnswer.line`.
     *
     * For a child surface, which needs its own register — the shared sentence names a *server*, and
     * that word is no use to the person reading the board. Everywhere else, leave it off.
     */
    message?: ReactNode;
    /** Whether to add the line about what is already on screen being out of date. */
    stale?: boolean;
    /**
     * Asks the screen to try the house again.
     *
     * Optional, and its absence is meaningful: a screen with no way to re-perform its queries draws
     * the notice without a control rather than a control that does nothing.
     */
    onTryAgain?: () => void;
    /** Size of that control. Defaults to `'sm'`; a child surface must pass `child` or `kiosk`. */
    size?: ButtonSize;
}

/**
 * What a screen says when its query stopped answering.
 *
 * The visible half of [`queryReachState`](../queryReachState.ts). Arc swallows a query's transport
 * failure and leaves the hook reporting `isSuccess: true, isPerforming: true` for ever, so without
 * something like this a dropped LAN is indistinguishable from a slow one — and 25 screens in this
 * app branch on `isPerforming` alone.
 *
 * ── Why a banner and not an empty state ──────────────────────────────────────────────────────────
 *
 * It sits **beside** whatever the screen already drew. Almost always there is something on screen —
 * yesterday's figures, a board that loaded before the drop, a list that is genuinely empty — and
 * replacing it with a full-page error would throw away data that is still the best the household
 * has. The one exception is a screen with nothing at all to draw, and that one uses `EmptyState`
 * with these words in it; see `Chores/Board/BoardPage.tsx`.
 *
 * `role='status'` rather than `'alert'`: it interrupts nothing, matching the board's own failure
 * line. A LAN that dropped is not an emergency and must not be announced as one on a wall tablet in
 * a kitchen.
 */
export const NoAnswerNotice = ({
    message,
    stale = false,
    onTryAgain,
    size = 'sm',
}: NoAnswerNoticeProps) => (
    <div
        role='status'
        className={cn(
            'flex flex-wrap items-center justify-between gap-3 rounded-home-md px-4 py-3',
            'bg-home-overdue-soft border border-home-border-subtle'
        )}
    >
        <p className='text-home-body font-semibold text-home-overdue-ink'>
            {message ?? strings.common.noAnswer.line}
            {stale && (
                <span className='block font-normal text-home-body-s'>
                    {strings.common.noAnswer.stale}
                </span>
            )}
        </p>
        {onTryAgain && (
            <Button variant='secondary' size={size} iconLeft='repeat' onClick={onTryAgain}>
                {strings.common.tryAgain}
            </Button>
        )}
    </div>
);

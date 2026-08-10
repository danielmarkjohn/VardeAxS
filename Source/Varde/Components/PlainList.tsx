import type { ReactNode } from 'react';

import { cn } from './cn';

/** Props for {@link PlainList}. */
export interface PlainListProps {
    /** The `<li>` elements. */
    children: ReactNode;
    /**
     * Accessible name for the list.
     *
     * Worth setting whenever the page holds more than one list, or when the list's length is itself
     * the information — "the whole plan", "what is still to get".
     */
    ariaLabel?: string;
    className?: string;
}

/**
 * An unordered list with its bullets removed and its list semantics kept.
 *
 * ⚠ **This component exists for one bug, and the bug is invisible in source review.** Safari and
 * every other WebKit browser *remove the list semantics from a `<ul>` whose `list-style` is `none`*
 * — the accessibility tree stops reporting a list and stops reporting how many items are in it.
 * That is deliberate on WebKit's part, it has been that way for years, and `role='list'` is the
 * documented way to put the semantics back. The kitchen tablet is not Safari, but a household phone
 * very well may be, and the information lost is exactly the thing a list is for: *how many*.
 *
 * So the marker and the role are removed and restored **together, in one place**, rather than being
 * two facts a person has to remember to write next to each other. Written by hand it was correct in
 * two of the fourteen styled lists in this repository, which is the expected hit rate for a rule
 * that lives in a comment.
 *
 * `p-0` and `m-0` come along because a list with no markers has no use for the indent the browser
 * reserves for them, and every caller was already clearing both.
 *
 * ```tsx
 * <PlainList className='flex flex-col gap-2' ariaLabel={strings.routines.today.wholePlanLabel}>
 *     {steps.map(step => <li key={step.id}>…</li>)}
 * </PlainList>
 * ```
 */
export const PlainList = ({ children, ariaLabel, className }: PlainListProps) => (
    <ul role='list' aria-label={ariaLabel} className={cn('m-0 list-none p-0', className)}>
        {children}
    </ul>
);

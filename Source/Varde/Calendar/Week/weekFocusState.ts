/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Which one day a week opens on, when there is only room to open one.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure — no React, no Arc, no clock, and deliberately no calendar or kitchen concept either. It
 * knows a day by two fields and nothing more.
 *
 * ── Why this exists at all ───────────────────────────────────────────────────────────────────────
 *
 * The wall tablet cannot draw seven columns of anything. `html[data-surface='kiosk']` puts the root
 * font at 20px, and `HouseShell` hands every `/house/*` screen the **phone** `PageShell`, whose
 * content column is `38rem` — 760 CSS px at that root, on a 1280px tablet and on a 1920px monitor
 * alike. Seven columns of that box are ~100px each while the type grew by a quarter, which is how
 * the week strip ended up printing "Mon 10 Augus" over the top of "Tue 11 Augus". Widening the
 * display does not help, because the cap is in rem and the rem got bigger.
 *
 * So the kiosk opens **one** day at full width and keeps the other six as a strip of tappable tiles.
 * Which day that is has to be decided somewhere, and the decision has edge cases — paging to a week
 * that holds no today, a day the household tapped before paging away from it — so it lives here,
 * where it can be specified, rather than inside a component where it cannot.
 *
 * ⚠ Both week screens ask this question and they must answer it identically. `CalendarWeek` is
 * shaped as a sibling of `KitchenWeek` precisely so the two weeks behave alike on the tablet, and a
 * second copy of this rule is exactly how that alignment quietly stops being true.
 *
 * ⚠ Its honest home is a shared root module beside `guids.ts` and `commandProblems.ts`. It sits
 * under `Calendar/Week/` because that is the week that needed it first, and because the root is not
 * this change's to add to. Moving it up is a rename, not a redesign.
 */

/** The least a day has to be for {@link focusedDayOf} to choose between them. */
export interface FocusableDay {
    /** The day's key. Stable, and unique within its week. */
    readonly key: string;
    /**
     * Whether the household's clock says this is today.
     *
     * Decided server-side and carried through, never recomputed here — a browser-side answer is
     * right for one day and then goes quietly wrong at local midnight, on a tablet nobody reloads.
     */
    readonly isToday: boolean;
}

/**
 * The key of the day a week opens on.
 *
 * Three rules, in this order, and the order is the whole design:
 *
 * 1. **What the household last tapped**, if that day is still one of the seven. A person who asked
 *    for Thursday is looking at Thursday, and a re-render must not walk them back to today.
 * 2. **Today**, when the week on screen holds it. This is a kitchen wall: the day being lived in is
 *    the one worth the space.
 * 3. **The first day of the week** otherwise — which is what a week the household paged to gets,
 *    since none of its seven days is today. Monday is the honest anchor, and it is the same Monday
 *    the server anchored on, so the two weeks stay aligned.
 *
 * Rule 1 deliberately checks membership rather than trusting the key. Paging keeps the chosen key
 * while replacing all seven days, so without that check the week after next would open on nothing
 * at all and the screen would go blank.
 *
 * @param days The week's days, in the server's order.
 * @param chosen The day the household last tapped, or `undefined` if they have not.
 * @returns The key to open on, or `undefined` when the week holds no days to open.
 */
export const focusedDayKeyOf = (
    days: readonly FocusableDay[],
    chosen: string | undefined
): string | undefined => {
    if (chosen !== undefined && days.some(day => day.key === chosen)) return chosen;

    const today = days.find(day => day.isToday);
    if (today) return today.key;

    return days.length > 0 ? days[0].key : undefined;
};

/**
 * The day a week opens on.
 *
 * The same decision as {@link focusedDayKeyOf}, resolved back to the caller's own day type so a view
 * can draw it. Generic rather than returning an index: an index is a second thing to keep in step
 * with the array, and this way a caller cannot pair the right key with the wrong day.
 *
 * @param days The week's days, in the server's order.
 * @param chosen The day the household last tapped, or `undefined` if they have not.
 * @returns The day to open, or `undefined` when the week holds no days to open.
 */
export const focusedDayOf = <TDay extends FocusableDay>(
    days: readonly TDay[],
    chosen: string | undefined
): TDay | undefined => {
    const key = focusedDayKeyOf(days, chosen);
    return key === undefined ? undefined : days.find(day => day.key === key);
};

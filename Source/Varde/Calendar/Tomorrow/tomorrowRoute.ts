/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Where «I morgen» is mounted, and why the constant lives here rather than beside the other eight.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ **This belongs in `houseShellState.ts`, with `housePaths` and `houseNavItems`, and it is here
 * because that file was being edited by somebody else when this screen was written.** It is a
 * deviation, it is the only one in this slice, and it should be closed rather than copied:
 *
 *   1. add `tomorrow: 'tomorrow'` to `housePaths`;
 *   2. add `{ path: housePaths.tomorrow, labelKey: 'tomorrow', icon: 'sun', requires: 'member' }`
 *      to `houseNavItems`, and `'tomorrow'` to `HouseNavItem`'s `labelKey` and `icon` unions;
 *   3. map that key to `strings.calendar.tomorrow.nav` in `HouseShell`'s `labelFor`;
 *   4. delete this file and take the route's path from `housePathTo` instead.
 *
 * Until then the spec in `for_houseShellState/` that asserts the pill row *is* the household's
 * screens does not know about this one — so the pill and the route are hand-written in
 * `HouseShell.tsx` and are covered by nothing. That is the cost, and it is stated rather than left
 * to be discovered.
 */

import { houseRoot } from '../../houseShellState';

/**
 * The route segment, relative to the household shell's mount path.
 *
 * What `HouseShell` declares its `<Route path=…>` as. It is a bare segment because that is what a
 * descendant route table wants; every *navigation* wants {@link tomorrowPath} instead.
 */
export const tomorrowRouteSegment = 'tomorrow';

/**
 * The screen's path from the root of the application.
 *
 * ⚠ **Absolute, and built from `houseRoot` rather than written out.** A bare `to='tomorrow'` on a
 * `NavLink` inside a descendant `<Routes>` resolves against **the current location**, not the
 * shell's mount path: standing on `/house/today` it renders `href="/house/today/tomorrow"`, which no
 * route matches, so it falls through to the catch-all — whose `<Navigate>` is relative for the same
 * reason, appending a segment each pass. Both shells shipped that defect once and it walked the URL
 * into hundreds of segments. Nothing in the suite can see it.
 *
 * `housePathTo` is the helper that exists for this, and it takes a `HouseScreen` — which this
 * screen is not yet, for the reason at the top of the file. Deriving from `houseRoot` is the same
 * guarantee by the same means, and it keeps `/house` stated once.
 */
export const tomorrowPath = `${houseRoot}/${tomorrowRouteSegment}`;

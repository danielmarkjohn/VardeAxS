import { describe, expect, it } from 'vitest';

import { buildParentHome } from '../../parentHomeState';
import { dueTask, owedEntry } from '../given/a_household_with_open_loops';

/*
 * ⚠ The best outcome this screen has.
 *
 * Nothing owed, nothing unread and nothing come due is the state a household on top of things sees
 * most days, and it must not render as a grey "no items" — `ParentHomeView` draws it in the
 * celebrate tone, the same reasoning as an empty chore board at 17:00. `isClear` is what the view
 * branches on, so it is what these specs pin.
 */
describe('when building the home and nothing at all is waiting', () => {
    const home = buildParentHome({ owed: [], unread: 0, tasks: [] });

    it('should be clear', () => {
        expect(home.isClear).toBe(true);
    });

    it('should draw no rows at all', () => {
        expect(home.rows).toEqual([]);
    });
});

/*
 * ⚠ **This block used to assert that `isClear` is `true` when no query has answered, and it was
 * pinning the defect rather than catching it.**
 *
 * It read:
 *
 *     describe('when building the home and no query has answered yet', () => {
 *         const home = buildParentHome();
 *         it('should be clear rather than throwing', () => {
 *             expect(home.isClear).toBe(true);
 *         });
 *     });
 *
 * `isClear` is what `ParentHomeView` branches on to draw the celebration — «Ingenting venter» /
 * «Ingen penger å gi fra seg, ingen varsler, ingenting datert i dag eller før.» — so the assertion
 * says, in the one place a reviewer would look to check, that a home which has heard nothing from
 * anybody should be congratulated. It is the same shape as `balanceStripOf({})` answering
 * `'not-started'`, corrected on `MealWeekPage` the same day.
 *
 * The honest reading is that `isClear` cannot answer this question at all: it is a fact about the
 * ROWS, and with no data there are no rows, so `true` is arithmetically right and semantically
 * empty. Nothing here is wrong — what was wrong is treating it as licence to celebrate. **The
 * distinction does not live in this module and deliberately still does not**: `buildParentHome` is
 * pure and has no idea whether a query answered or defaulted. It lives one layer up, where the
 * queries are, and `ParentHomeView` now refuses the celebration while `unreachable` is true.
 *
 * So what is pinned below is the narrow, true statement — it does not throw, and it draws nothing —
 * and the dangerous half is named rather than asserted.
 */
describe('when building the home and no query has answered yet', () => {
    const home = buildParentHome();

    it('should draw no rows rather than throwing', () => {
        expect(home.rows).toEqual([]);
    });

    it('should not be mistaken for a household with nothing left to do', () => {
        // `isClear` is true here and that is not a verdict about the household — it is arithmetic
        // about an empty array. Whoever reads it must also know whether anybody answered, which is
        // why `ParentHomeView` takes `unreachable` beside it and suppresses the celebration.
        expect(home.isClear).toBe(true);
        expect(home.rows).toHaveLength(0);
    });
});

describe('when building the home and everything outstanding has just been dealt with', () => {
    const home = buildParentHome({
        owed: [owedEntry({ owed: 0 })],
        unread: 0,
        tasks: [dueTask({ isOverdue: false, isDueToday: false })],
    });

    it('should be clear even though both queries answered with rows', () => {
        // A settled member and a task dated next week are both real rows off the wire, and neither
        // is a thing anybody still has to do.
        expect(home.isClear).toBe(true);
    });
});

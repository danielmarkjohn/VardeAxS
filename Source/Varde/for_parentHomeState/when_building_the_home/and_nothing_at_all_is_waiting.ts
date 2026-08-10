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

describe('when building the home and no query has answered yet', () => {
    const home = buildParentHome();

    it('should be clear rather than throwing', () => {
        expect(home.isClear).toBe(true);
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

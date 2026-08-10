import { describe, expect, it } from 'vitest';

import { buildParentHome } from '../../parentHomeState';
import { dueTask, owedEntry } from '../given/a_household_with_open_loops';

/*
 * A row with nothing in it is omitted, not greyed out and not drawn as a zero.
 *
 * "Nothing is owed" is not a thing anybody has failed to do, and a permanent row that is usually
 * empty is a standing reminder with no off switch — the shape NEURODIVERGENCE.md §4.5 objects to.
 * Omitting it is also what makes the celebrate-tone empty state reachable at all.
 */
describe('when building the home and only the money row has anything', () => {
    const home = buildParentHome({ owed: [owedEntry()], unread: 0, tasks: [] });

    it('should draw the money row alone', () => {
        expect(home.rows.map(row => row.kind)).toEqual(['money']);
    });

    it('should not be clear', () => {
        expect(home.isClear).toBe(false);
    });
});

describe('when building the home and only the unread row has anything', () => {
    const home = buildParentHome({ owed: [], unread: 1, tasks: [dueTask({ isDueToday: false })] });

    it('should draw the unread row alone', () => {
        expect(home.rows.map(row => row.kind)).toEqual(['unread']);
    });
});

describe('when building the home and only the tasks row has anything', () => {
    const home = buildParentHome({ owed: [], unread: 0, tasks: [dueTask()] });

    it('should draw the tasks row alone', () => {
        expect(home.rows.map(row => row.kind)).toEqual(['tasks']);
    });
});

describe('when building the home and a count arrived as nothing at all', () => {
    const home = buildParentHome({ unread: undefined });

    it('should not turn a missing count into a row', () => {
        // A query that has not answered is not "zero notices", but it renders identically — and a
        // row saying nothing is waiting is a row about something nobody has to do.
        expect(home.rows).toEqual([]);
    });
});

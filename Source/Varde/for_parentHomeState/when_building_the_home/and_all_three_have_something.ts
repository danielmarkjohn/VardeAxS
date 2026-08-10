import { describe, expect, it } from 'vitest';

import { buildParentHome, homeRowOrder } from '../../parentHomeState';
import { dueTask, owedEntry } from '../given/a_household_with_open_loops';

describe('when building the home and all three have something', () => {
    const home = buildParentHome({
        owed: [owedEntry({ memberId: 'emily', name: 'Emily', owed: 18 })],
        unread: 3,
        tasks: [dueTask()],
    });

    it('should draw all three rows', () => {
        expect(home.rows.map(row => row.kind)).toEqual(['money', 'unread', 'tasks']);
    });

    it('should draw them in the order the module publishes', () => {
        // The order is fixed and never rearranged by size, age or urgency. Sorting rows by "how bad
        // it is" is the first step towards a severity, which is a score.
        expect(home.rows.map(row => row.kind)).toEqual(homeRowOrder);
    });

    it('should not be clear', () => {
        expect(home.isClear).toBe(false);
    });

    it('should carry what the household has not handed over', () => {
        const money = home.rows.find(row => row.kind === 'money');

        expect(money?.total).toEqual(18);
        expect(money?.lines.map(line => line.name)).toEqual(['Emily']);
    });

    it('should carry how many notices are waiting', () => {
        expect(home.rows.find(row => row.kind === 'unread')?.count).toEqual(3);
    });

    it('should carry the tasks whose day has come', () => {
        const tasks = home.rows.find(row => row.kind === 'tasks');

        expect(tasks?.lines.map(line => line.title)).toEqual(['Ring rørleggeren']);
        expect(tasks?.more).toEqual(0);
    });
});

import { describe, expect, it } from 'vitest';

import { buildParentHome, tasksShownOnHome } from '../../parentHomeState';
import { dueTask } from '../given/a_household_with_open_loops';

describe('when building the home and the board holds more than the home draws', () => {
    const eight = Array.from({ length: 8 }, (_, index) =>
        dueTask({ taskId: `task-${index}`, title: `Oppgave ${index}` })
    );
    const home = buildParentHome({ tasks: eight });
    const tasks = home.rows.find(row => row.kind === 'tasks');

    it('should draw only as many as fit', () => {
        expect(tasks?.lines).toHaveLength(tasksShownOnHome);
    });

    it('should draw the first of them, not a sample', () => {
        // The board's order is the order a person reads them in, so the ones that fit are the ones
        // at the top of it.
        expect(tasks?.lines.map(line => line.id)).toEqual([
            'task-0',
            'task-1',
            'task-2',
            'task-3',
            'task-4',
        ]);
    });

    it('should say how many more there are', () => {
        expect(tasks?.more).toEqual(3);
    });

    it('should say none are left over when they all fit', () => {
        expect(buildParentHome({ tasks: eight.slice(0, 2) }).rows[0]).toEqual({
            kind: 'tasks',
            lines: expect.anything(),
            more: 0,
        });
    });
});

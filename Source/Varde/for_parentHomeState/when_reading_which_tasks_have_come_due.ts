import { describe, expect, it } from 'vitest';

import { dueTaskLines, hasComeDue, tasksShownOnHome } from '../parentHomeState';
import { dueTask } from './given/a_household_with_open_loops';

describe('when reading which tasks have come due', () => {
    const overdue = dueTask({ taskId: 'bilen', title: 'Vaske bilen', isOverdue: true, isDueToday: false });
    const today = dueTask({ taskId: 'rorleggeren', title: 'Ring rørleggeren', isDueToday: true });
    const later = dueTask({ taskId: 'dekk', title: 'Bytte dekk', isOverdue: false, isDueToday: false });
    const undated = dueTask({
        taskId: 'lyspaere',
        title: 'Kjøpe lyspære',
        due: undefined,
        isOverdue: false,
        isDueToday: false,
    });

    it('should count a task whose day has passed', () => {
        expect(hasComeDue(overdue)).toBe(true);
    });

    it('should count a task whose day is today', () => {
        expect(hasComeDue(today)).toBe(true);
    });

    it('should leave out a task whose day is still ahead', () => {
        expect(hasComeDue(later)).toBe(false);
    });

    it('should leave out a task nobody put a date on', () => {
        // A task with no date is never overdue. Nothing was promised, so nothing was missed — and a
        // home that lists every note somebody jotted down is a home nobody writes notes for.
        expect(hasComeDue(undated)).toBe(false);
    });

    it('should keep the board order rather than sorting again', () => {
        // The server already returns overdue oldest first, then by how soon. Re-sorting here would
        // make the same two tasks swap places between the home and the board.
        expect(dueTaskLines([overdue, today, later, undated]).map(line => line.id)).toEqual([
            'bilen',
            'rorleggeren',
        ]);
    });

    it('should say nothing about who owns a task', () => {
        // Whether somebody else has been slow is not a fact this screen is allowed to carry.
        const [line] = dueTaskLines([overdue]);

        expect(Object.keys(line).sort()).toEqual(['due', 'id', 'isOverdue', 'isUnassigned', 'title']);
    });

    it('should still say when nobody has taken one on', () => {
        // The mental-load failure is never the job somebody owns.
        const [line] = dueTaskLines([dueTask({ isUnassigned: true })]);

        expect(line.isUnassigned).toBe(true);
    });

    it('should answer with nothing when the query has not come back', () => {
        expect(dueTaskLines()).toEqual([]);
    });

    it('should draw a handful before it points at the board', () => {
        expect(tasksShownOnHome).toEqual(5);
    });
});

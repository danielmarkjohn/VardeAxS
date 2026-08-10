import { describe, expect, it } from 'vitest';

import { bandFor, buildTaskBoard, taskCount } from '../../taskBoardState';
import { aTask } from '../given/entries';

/*
 * The precedence, and the file that goes red when somebody reorders it.
 *
 * Three of `TaskBoardEntry`'s four booleans can be true of the same task at once — a job of mine,
 * dated yesterday, is overdue AND mine AND not unassigned — so banding is a precedence rather than
 * a filter, and every case below is a task that qualifies for two bands and belongs in exactly one.
 */
describe('when banding the board and one task answers to several bands at once', () => {
    const overdueAndMine = aTask({
        taskId: 'task-1',
        isOverdue: true,
        isMine: true,
        isUnassigned: false,
    });

    const overdueAndUnowned = aTask({ taskId: 'task-2', isOverdue: true, isUnassigned: true });

    const dueTodayAndMine = aTask({
        taskId: 'task-3',
        isDueToday: true,
        isMine: true,
        isUnassigned: false,
    });

    const mineWithNoDay = aTask({ taskId: 'task-4', isMine: true, isUnassigned: false });

    const unownedWithNoDay = aTask({ taskId: 'task-5', isUnassigned: true });

    it('should put a task of my own that is late in the overdue band', () => {
        expect(bandFor(overdueAndMine)).toBe('overdue');
    });

    it('should put a late task nobody has taken on in the overdue band as well', () => {
        expect(bandFor(overdueAndUnowned)).toBe('overdue');
    });

    it('should put a task of my own that is wanted today under today', () => {
        expect(bandFor(dueTodayAndMine)).toBe('dueToday');
    });

    it('should keep a task of my own above the ones nobody has taken on', () => {
        expect(bandFor(mineWithNoDay)).toBe('mine');
        expect(bandFor(unownedWithNoDay)).toBe('unassigned');
    });

    it('should draw each task exactly once', () => {
        const groups = buildTaskBoard([
            overdueAndMine,
            overdueAndUnowned,
            dueTodayAndMine,
            mineWithNoDay,
            unownedWithNoDay,
        ]);

        expect(taskCount(groups)).toBe(5);
        expect(groups.overdue.map(card => card.id)).toEqual(['task-1', 'task-2']);
        expect(groups.dueToday.map(card => card.id)).toEqual(['task-3']);
        expect(groups.mine.map(card => card.id)).toEqual(['task-4']);
        expect(groups.unassigned.map(card => card.id)).toEqual(['task-5']);
    });
});

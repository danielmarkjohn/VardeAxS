import { describe, expect, it } from 'vitest';

import { bandsWithTasks, buildTaskBoard, taskBands } from '../../taskBoardState';
import { dueToday, mine, overdue, somebodyElses, unassigned } from '../given/entries';

describe('when banding the board and the whole household is being looked at', () => {
    const groups = buildTaskBoard([
        overdue('task-1'),
        dueToday('task-2'),
        mine('task-3'),
        unassigned('task-4'),
        somebodyElses('task-5'),
    ]);

    it('should give a task somebody else has taken on a band of its own', () => {
        expect(groups.elsewhere.map(card => card.id)).toEqual(['task-5']);
    });

    it('should not let it fall in with the ones nobody has taken on', () => {
        expect(groups.unassigned.map(card => card.id)).toEqual(['task-4']);
    });

    it('should draw the bands in the order a person reads them', () => {
        expect(taskBands).toEqual(['overdue', 'dueToday', 'mine', 'unassigned', 'elsewhere']);
    });

    it('should skip the bands with nothing in them', () => {
        const onlyLate = buildTaskBoard([overdue('task-1')]);
        expect(bandsWithTasks(onlyLate)).toEqual(['overdue']);
    });

    it('should keep the server order inside a band rather than sorting again', () => {
        const twoLate = buildTaskBoard([overdue('task-b'), overdue('task-a')]);
        expect(twoLate.overdue.map(card => card.id)).toEqual(['task-b', 'task-a']);
    });

    it('should mark only the task whose command is in flight', () => {
        const withBusy = buildTaskBoard([overdue('task-1'), dueToday('task-2')], {
            busy: { taskId: 'task-2', action: 'drop' },
        });
        expect(withBusy.overdue[0].busy).toBe(false);
        expect(withBusy.overdue[0].busyAction).toBeUndefined();
        expect(withBusy.dueToday[0].busy).toBe(true);
        expect(withBusy.dueToday[0].busyAction).toBe('drop');
    });
});

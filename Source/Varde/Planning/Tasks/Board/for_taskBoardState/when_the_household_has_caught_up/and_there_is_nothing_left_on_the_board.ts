import { describe, expect, it } from 'vitest';

import { bandsWithTasks, buildTaskBoard, isBoardClear, taskCount } from '../../taskBoardState';
import { unassigned } from '../given/entries';

describe('when the household has caught up and there is nothing left on the board', () => {
    const clear = buildTaskBoard([]);

    it('should say the board is clear', () => {
        expect(isBoardClear(clear)).toBe(true);
    });

    it('should have no band worth drawing', () => {
        expect(bandsWithTasks(clear)).toEqual([]);
    });

    it('should count nothing', () => {
        expect(taskCount(clear)).toBe(0);
    });

    it('should stop saying so the moment one thing is written down', () => {
        expect(isBoardClear(buildTaskBoard([unassigned('task-1')]))).toBe(false);
    });

    it('should cope with a query that has not answered yet', () => {
        expect(isBoardClear(buildTaskBoard())).toBe(true);
    });
});

import { describe, expect, it } from 'vitest';

import { bandFor, ownershipActionFor } from '../../taskBoardState';
import { aTask } from '../given/entries';

describe('when offering the ownership action and tasks are late, due today or undated', () => {
    it('should offer to take an unassigned task even when it sits in the overdue band', () => {
        const task = aTask({ isOverdue: true, isUnassigned: true });

        expect(bandFor(task)).toBe('overdue');
        expect(ownershipActionFor(task)).toBe('take');
    });

    it('should offer to release my task even when it sits in the today band', () => {
        const task = aTask({ isDueToday: true, isMine: true, isUnassigned: false });

        expect(bandFor(task)).toBe('dueToday');
        expect(ownershipActionFor(task)).toBe('release');
    });

    it('should offer no ownership action for somebody else\'s undated task', () => {
        const task = aTask({ owner: 'member-2', isMine: false, isUnassigned: false });

        expect(bandFor(task)).toBe('elsewhere');
        expect(ownershipActionFor(task)).toBeUndefined();
    });
});

import { describe, expect, it } from 'vitest';

import { coversEveryLine, noticeIdsIn } from '../../inboxState';
import { aSaturdayMorning } from '../given/digest';

describe('when putting a group behind you and it stands for a whole Saturday morning', () => {
    const morning = aSaturdayMorning();

    it('should cover every notice the one line was standing in for', () => {
        expect(noticeIdsIn(morning)).toEqual([41, 39, 37, 22]);
    });

    it('should leave the newest notice no more covered than the oldest', () => {
        expect(noticeIdsIn(morning)).toHaveLength(4);
    });

    it('should agree that clearing it empties the group', () => {
        expect(coversEveryLine(morning)).toBe(true);
    });
});

import { describe, expect, it } from 'vitest';

import {
    coversEveryLine,
    groupsOf,
    linesInGroup,
    showsTotal,
    waitingCount,
} from '../../inboxState';
import { aDigest, aSaturdayMorning } from '../given/digest';

describe('when reading the digest and a Saturday morning became one line', () => {
    const morning = aSaturdayMorning();
    const digest = aDigest([morning]);

    it('should offer the household one thing to read rather than four', () => {
        expect(groupsOf(digest)).toHaveLength(1);
    });

    it('should still say how many times it happened', () => {
        expect(linesInGroup(morning)).toBe(4);
    });

    it('should count every line towards what is waiting', () => {
        expect(waitingCount(digest)).toBe(4);
    });

    it('should show what the morning came to, because the money is real', () => {
        expect(showsTotal(morning)).toBe(true);
    });

    it('should know it is carrying every line it counts', () => {
        expect(coversEveryLine(morning)).toBe(true);
    });
});

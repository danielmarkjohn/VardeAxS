import { describe, expect, it } from 'vitest';

import { coversEveryLine, noticeIdsIn } from '../../inboxState';
import { aGroup, aLine } from '../given/digest';

describe('when putting a group behind you and fewer lines arrived than it counts', () => {
    const group = aGroup({ count: 4, newest: 41, entries: [aLine(41), aLine(39)] });

    it('should put behind you only the notices it actually received', () => {
        expect(noticeIdsIn(group)).toEqual([41, 39]);
    });

    it('should say the group will not empty, rather than letting the count stick', () => {
        expect(coversEveryLine(group)).toBe(false);
    });

    it('should put nothing behind you when no lines arrived at all', () => {
        expect(noticeIdsIn(aGroup({ count: 2, entries: undefined }))).toEqual([]);
    });
});

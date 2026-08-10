import { describe, expect, it } from 'vitest';

import { linesInGroup, showsTotal } from '../../inboxState';
import { aGroup, aLine } from '../given/digest';

describe('when reading the digest and a morning of plikter earned nothing', () => {
    const morning = aGroup({
        count: 3,
        total: 0,
        newest: 30,
        entries: [aLine(30, { title: 'Re sengen' }), aLine(28), aLine(21)],
    });

    it('should still say the chores were done', () => {
        expect(linesInGroup(morning)).toBe(3);
    });

    it('should print no amount beside them, rather than nothing in kroner', () => {
        expect(showsTotal(morning)).toBe(false);
    });
});

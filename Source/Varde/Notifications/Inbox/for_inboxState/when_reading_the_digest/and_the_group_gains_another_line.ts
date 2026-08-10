import { describe, expect, it } from 'vitest';

import { groupKey } from '../../inboxState';
import { aGroup, aLine, saturday, sunday } from '../given/digest';

describe('when reading the digest and the group gains another line', () => {
    const before = aGroup({ count: 2, newest: 12, entries: [aLine(12), aLine(9)] });
    const after = aGroup({ count: 3, newest: 18, entries: [aLine(18), aLine(12), aLine(9)] });

    it('should stay the same group when a newer notice joins it', () => {
        expect(groupKey(after)).toBe(groupKey(before));
    });

    it('should be a different group on a different day', () => {
        expect(groupKey(aGroup({ on: sunday }))).not.toBe(groupKey(aGroup({ on: saturday })));
    });

    it('should be a different group for a different member', () => {
        expect(groupKey(aGroup({ about: 'someone-else' }))).not.toBe(groupKey(aGroup()));
    });
});

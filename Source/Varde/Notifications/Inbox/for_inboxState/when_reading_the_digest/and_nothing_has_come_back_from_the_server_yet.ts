import { describe, expect, it } from 'vitest';

import { groupsOf, waitingCount } from '../../inboxState';
import { aGroup } from '../given/digest';

describe('when reading the digest and nothing has come back from the server yet', () => {
    it('should read an absent digest as nothing waiting', () => {
        expect(groupsOf(undefined)).toEqual([]);
        expect(waitingCount(undefined)).toBe(0);
    });

    it('should read the empty object the query starts on as nothing waiting', () => {
        expect(groupsOf({})).toEqual([]);
        expect(waitingCount({})).toBe(0);
    });

    it('should take the total the server stated rather than counting for itself', () => {
        expect(waitingCount({ unreadCount: 4, groups: [aGroup({ count: 4 })] })).toBe(4);
    });

    it('should fall back to the groups when the total is missing', () => {
        expect(waitingCount({ groups: [aGroup({ count: 4 }), aGroup({ count: 2 })] })).toBe(6);
    });

    it('should never print a negative count', () => {
        expect(waitingCount({ unreadCount: -3, groups: [] })).toBe(0);
    });
});

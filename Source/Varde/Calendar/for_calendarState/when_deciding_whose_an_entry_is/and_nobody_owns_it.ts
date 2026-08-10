import { describe, expect, it } from 'vitest';

import { ownerFor, type MemberLike } from '../../calendarState';

const emily: MemberLike = {
    memberId: '11111111-1111-1111-1111-111111111111',
    name: 'Emily',
    avatar: 'fox',
};

describe('when deciding whose an entry is and nobody owns it', () => {
    it("should read an unset owner as the household's rather than as nobody's", () => {
        expect(ownerFor('00000000-0000-0000-0000-000000000000', [emily])).toEqual({
            kind: 'household',
        });
    });

    it('should treat a missing owner field the same way', () => {
        expect(ownerFor(undefined, [emily])).toEqual({ kind: 'household' });
    });
});

describe('when deciding whose an entry is and a member owns it', () => {
    it('should name the member and hand over their avatar', () => {
        expect(ownerFor(emily.memberId, [emily])).toEqual({
            kind: 'member',
            memberId: '11111111-1111-1111-1111-111111111111',
            name: 'Emily',
            avatar: 'fox',
        });
    });

    /*
     * Two Guids for one value are two different objects, so `===` on the values is always false.
     * A deserialized `Guid` also spells itself in whatever case the wire used.
     */
    it('should match an id whatever object or casing it arrived as', () => {
        const asObject = { toString: () => '11111111-1111-1111-1111-111111111111'.toUpperCase() };
        expect(ownerFor(asObject, [emily])).toMatchObject({ kind: 'member', name: 'Emily' });
    });
});

describe('when deciding whose an entry is and the household list has not caught up', () => {
    it("should draw no name at all rather than guessing somebody else's", () => {
        expect(ownerFor('99999999-9999-9999-9999-999999999999', [emily])).toEqual({
            kind: 'unknown',
        });
    });

    it('should not fall back to the household when the entry plainly belongs to somebody', () => {
        expect(ownerFor(emily.memberId, []).kind).not.toBe('household');
    });
});

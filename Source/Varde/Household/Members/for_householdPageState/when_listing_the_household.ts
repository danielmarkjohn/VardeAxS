import { describe, expect, it } from 'vitest';

import { MemberRole } from '../../MemberRole';
import {
    activeMembers,
    administratorCount,
    isUnassigned,
    orderedMembers,
    roleLabelKey,
    takenAvatars,
    unsetMemberId,
    type MemberRowLike,
} from '../householdPageState';

const member = (name: string, role: MemberRole, isHere = true): MemberRowLike => ({
    name,
    role,
    isHere,
});

describe('when listing the household', () => {
    it('should put the administrator first and the children last', () => {
        // The person who has to be found when something needs changing is at the top; the order
        // matches `MemberProfile.Everyone` on the server so the two screens never disagree.
        const ordered = orderedMembers([
            member('Emily', MemberRole.child),
            member('Mum', MemberRole.administrator),
            member('Dad', MemberRole.parent),
        ]);

        expect(ordered.map((row) => row.name)).toEqual(['Mum', 'Dad', 'Emily']);
    });

    it('should order alphabetically inside a role', () => {
        const ordered = orderedMembers([
            member('Oskar', MemberRole.child),
            member('Emily', MemberRole.child),
        ]);

        expect(ordered.map((row) => row.name)).toEqual(['Emily', 'Oskar']);
    });

    it('should not mutate what it was handed', () => {
        const members = [
            member('Emily', MemberRole.child),
            member('Mum', MemberRole.administrator),
        ];
        orderedMembers(members);
        expect(members.map((row) => row.name)).toEqual(['Emily', 'Mum']);
    });

    it('should count only the administrators who are here', () => {
        // At least one is required. The backend enforces it; this only reports where things stand.
        expect(
            administratorCount([
                member('Mum', MemberRole.administrator),
                member('Grandad', MemberRole.administrator, false),
                member('Dad', MemberRole.parent),
            ]),
        ).toEqual(1);
    });

    it('should remove a stepped-back member without reordering everybody else', () => {
        const emily = member('Emily', MemberRole.child);
        const oskar = member('Oskar', MemberRole.child, false);
        const mum = member('Mum', MemberRole.administrator);

        expect(activeMembers([emily, oskar, mum])).toEqual([emily, mum]);
    });

    it('should keep a member whose older document has no presence field', () => {
        const older: MemberRowLike = { name: 'Emily', role: MemberRole.child };
        expect(activeMembers([older])).toEqual([older]);
    });
});

describe('when labelling a role', () => {
    it('should name each role', () => {
        expect(roleLabelKey(MemberRole.child)).toEqual('child');
        expect(roleLabelKey(MemberRole.parent)).toEqual('parent');
        expect(roleLabelKey(MemberRole.administrator)).toEqual('administrator');
    });

    it('should fall back rather than blank the cell for a role it has not met', () => {
        // A role added on the server before the frontend learns about it prints "Not set", which is
        // wrong but legible. An undefined key prints nothing at all, which reads as a defect in the
        // member rather than in the build.
        expect(roleLabelKey(MemberRole.none)).toEqual('none');
        expect(roleLabelKey(99 as MemberRole)).toEqual('none');
    });
});

describe('when working out which avatars are spoken for', () => {
    it('should list the ones in use', () => {
        expect(takenAvatars([{ avatar: 'fox' }, { avatar: 'owl' }])).toEqual([
            'fox',
            'owl',
        ]);
    });

    it('should list a shared avatar once', () => {
        expect(takenAvatars([{ avatar: 'fox' }, { avatar: 'fox' }])).toEqual(['fox']);
    });

    it('should ignore a member with no picture', () => {
        expect(takenAvatars([{ avatar: '' }, { avatar: 'fox' }])).toEqual(['fox']);
    });
});

describe('when reading whether something belongs to anybody', () => {
    it('should treat the unset sentinel as nobody in particular', () => {
        expect(isUnassigned(unsetMemberId)).toBe(true);
        expect(isUnassigned(unsetMemberId.toUpperCase())).toBe(true);
    });

    it('should treat a missing value as nobody in particular', () => {
        expect(isUnassigned(undefined)).toBe(true);
        expect(isUnassigned('')).toBe(true);
    });

    it('should treat a real member id as assigned', () => {
        expect(isUnassigned('11111111-1111-1111-1111-111111111111')).toBe(false);
    });
});

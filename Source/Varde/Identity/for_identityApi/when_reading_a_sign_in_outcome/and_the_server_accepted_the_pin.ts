import { describe, expect, it } from 'vitest';

import { MemberRole } from '../../../Household/MemberRole';
import { readSignInOutcome } from '../../identityApi';

const emily = {
    memberId: '3f1a2b4c-5d6e-4f80-9a1b-2c3d4e5f6071',
    name: 'Emily',
    avatar: 'fox',
    role: MemberRole.child,
};

describe('when reading a sign-in outcome and the server accepted the pin', () => {
    const outcome = readSignInOutcome(200, emily);

    it('should report that the member is signed in', () => {
        expect(outcome.kind).toBe('signed-in');
    });

    it('should carry the member the cookie now names', () => {
        expect(outcome.kind === 'signed-in' && outcome.member.name).toBe('Emily');
        expect(outcome.kind === 'signed-in' && outcome.member.avatar).toBe('fox');
    });

    it('should parse the id into a Guid the queries can be given', () => {
        expect(outcome.kind === 'signed-in' && outcome.member.memberId.toString()).toBe(
            emily.memberId,
        );
    });

    it('should read a role sent as a name as well as one sent as a number', () => {
        const named = readSignInOutcome(200, { ...emily, role: 'Administrator' });

        expect(named.kind === 'signed-in' && named.member.role).toBe(
            MemberRole.administrator,
        );
    });

    it('should not claim a sign-in when the body carried no member', () => {
        expect(readSignInOutcome(200, undefined).kind).toBe('unavailable');
    });
});

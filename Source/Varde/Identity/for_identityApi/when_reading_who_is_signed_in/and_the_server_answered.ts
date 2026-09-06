import { describe, expect, it } from 'vitest';

import { MemberRole } from '../../../Household/MemberRole';
import { readCurrentMemberOutcome } from '../../identityApi';

/*
 * The other half of `and_the_server_could_not_say`, and it is what stops that fix from being
 * written as "treat everything cautiously". A settled answer has to stay settled: a household with
 * nobody signed in must reach the member picker, not a screen saying the house is unreachable, or
 * the tablet becomes unusable in the ordinary case instead of the rare one.
 */
describe('when reading who is signed in and the server answered', () => {
    const pappa = {
        memberId: '6f3b0b8e-6f1c-4b2f-9a01-8f0e2a1d4c55',
        name: 'Pappa',
        avatar: 'bear',
        role: MemberRole.parent,
    };

    it('should read a member as signed in', () => {
        const outcome = readCurrentMemberOutcome(200, pappa);
        expect(outcome.kind).toBe('signed-in');
        expect(outcome.kind === 'signed-in' && outcome.member.name).toBe('Pappa');
    });

    it('should read a null body as nobody, settled', () => {
        expect(readCurrentMemberOutcome(200, JSON.parse('null'))).toEqual({
            kind: 'anonymous',
        });
    });

    /*
     * `/me` is `AllowAnonymous`, so neither of these should ever arrive. If one does, the server
     * has looked at the credential and declined it, which is a statement about who is signed in
     * rather than a failure to make one — so the picker is still the right screen.
     */
    it('should read a declined credential as nobody rather than as an outage', () => {
        expect(readCurrentMemberOutcome(401, undefined)).toEqual({ kind: 'anonymous' });
        expect(readCurrentMemberOutcome(403, undefined)).toEqual({ kind: 'anonymous' });
    });
});

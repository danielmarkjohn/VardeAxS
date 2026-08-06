import { describe, expect, it } from 'vitest';

import { toCurrentMember } from '../../identityApi';

/*
 * `/api/identity/me` answers `200` with a null body when nobody is signed in — signing in is not an
 * error condition, it is the resting state of a wall tablet. So "nobody" has to be read out of the
 * body, and every shape the wire can produce has to land on `undefined` rather than on a member
 * whose name is the empty string.
 */
describe('when reading who is signed in and nobody is', () => {
    it('should read a null body as nobody', () => {
        expect(toCurrentMember(JSON.parse('null'))).toBeUndefined();
    });

    it('should read an empty body as nobody', () => {
        expect(toCurrentMember(undefined)).toBeUndefined();
    });

    it('should read a body with no member id as nobody', () => {
        expect(toCurrentMember({ name: 'Emily' })).toBeUndefined();
    });

    it('should read a body whose member id is not a Guid as nobody', () => {
        expect(toCurrentMember({ memberId: 'emily' })).toBeUndefined();
    });
});

import { Guid } from '@cratis/fundamentals';
import { describe, expect, it } from 'vitest';

import { MemberRole } from '../../../../Household/MemberRole';
import type { Member } from '../../../../Household/Members/Listing/Listing';
import { helpingGate, memberBeingHelped } from '../../helpingBoardState';

const emilyId = Guid.parse('11111111-2222-3333-4444-555555555555');

const aMember = (id: Guid, name: string): Member => ({
    id,
    name,
    avatar: 'fox',
    role: MemberRole.child,
    requiresPin: false,
    isHere: true,
});

const household = [aMember(emilyId, 'Emily'), aMember(Guid.create(), 'Oskar')];

describe('when finding the member a route names and the household has not answered yet', () => {
    it('should find her by the id in the route', () => {
        expect(memberBeingHelped(household, emilyId.toString())?.name).toEqual('Emily');
    });

    it('should carry her name and her picture and nothing else', () => {
        // ⚠ Three fields, on purpose. This screen may draw her name and her avatar; a level, a
        // streak or a balance arriving here is the monitoring surface D18 refuses, and the surest
        // way not to draw one is for this module never to hold it.
        expect(
            Object.keys(memberBeingHelped(household, emilyId.toString()) ?? {}).sort(),
        ).toEqual(['avatar', 'id', 'name']);
    });

    it('should still find her when the id was typed in capitals', () => {
        // The id comes out of a URL, which a person may have typed or pasted. A `Guid` in capitals
        // is the same member, and refusing it draws "nobody here by that name" at somebody standing
        // in the household list one screen up.
        expect(
            memberBeingHelped(household, emilyId.toString().toUpperCase())?.name,
        ).toEqual('Emily');
    });

    it('should find nobody for an id the household does not have', () => {
        expect(memberBeingHelped(household, Guid.create().toString())).toBeUndefined();
    });

    it('should find nobody for a member who has stepped back', () => {
        const steppedBack = { ...aMember(emilyId, 'Emily'), isHere: false };
        expect(memberBeingHelped([steppedBack], emilyId.toString())).toBeUndefined();
    });

    it('should find nobody for a route with no id in it', () => {
        expect(memberBeingHelped(household, '')).toBeUndefined();
        expect(memberBeingHelped(household, '   ')).toBeUndefined();
    });

    it('should wait rather than deny her while the household list is still coming', () => {
        // ⚠ The whole of this spec file's title. An unanswered list contains nobody, so deciding on
        // membership first tells a parent that Emily does not live here — every time, for as long as
        // the query takes. Same guard as `mayClaimNothingStanding`, one question earlier.
        expect(
            helpingGate({ householdHasAnswered: false, memberIsInTheHousehold: false }),
        ).toEqual('waiting');
    });

    it('should say there is nobody by that id once the household has answered', () => {
        expect(
            helpingGate({ householdHasAnswered: true, memberIsInTheHousehold: false }),
        ).toEqual('noSuchMember');
    });

    it('should draw the board as soon as she is known', () => {
        expect(
            helpingGate({ householdHasAnswered: true, memberIsInTheHousehold: true }),
        ).toEqual('board');
    });
});

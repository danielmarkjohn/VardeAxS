import { describe, expect, it } from 'vitest';

import { profilesForPresentMembers, retainedMembers } from '../familyPageState';

describe('when a fully settled member has stepped back', () => {
    const emily = { id: 'emily', name: 'Emily', isHere: false, owed: 0, promises: [] };
    const pappa = { id: 'pappa', name: 'Pappa', isHere: true, owed: 0, promises: [] };
    const mamma = { id: 'mamma', name: 'Mamma', isHere: false, owed: 0, promises: [] };
    const retained = retainedMembers([emily, pappa, mamma]);

    it('keeps the settled member reachable for history', () => {
        expect(retained).toContain(emily);
    });

    it('leaves present members on the active overview instead', () => {
        expect(retained).not.toContain(pappa);
    });

    it('preserves the household roster order', () => {
        expect(retained.map((member) => member.name)).toEqual(['Emily', 'Mamma']);
    });

    it('removes the same member from a retained active-profile snapshot', () => {
        const staleProfiles = [
            { memberId: 'emily', name: 'Emily' },
            { memberId: 'pappa', name: 'Pappa' },
        ];
        expect(
            profilesForPresentMembers(staleProfiles, [emily, pappa, mamma]).map(
                (profile) => profile.name,
            ),
        ).toEqual(['Pappa']);
    });
});

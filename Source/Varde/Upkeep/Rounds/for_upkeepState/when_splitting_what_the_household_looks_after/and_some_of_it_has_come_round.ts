import { describe, expect, it } from 'vitest';

import { groupUpkeep } from '../../upkeepState';
import { aHouseholdInAugust, looksAfter } from '../given/what_the_house_looks_after';

describe('when splitting what the household looks after and some of it has come round', () => {
    it('should put the things that want doing in their own group', () => {
        expect(groupUpkeep(aHouseholdInAugust).wantsDoing.map(card => card.title)).toEqual([
            'Bytte batteri i røykvarsleren',
            'Service på sykkelen',
        ]);
    });

    it('should leave everything else resting', () => {
        expect(groupUpkeep(aHouseholdInAugust).resting.map(card => card.title)).toEqual([
            'Avkalke vannkokeren',
        ]);
    });

    it('should keep the order the server sent, which is by name', () => {
        // Never re-sorted by how long it has been. That is a ranking of the household's failures with
        // a neutral-sounding key, and it puts the most guilt-laden row where the eye lands first.
        const byName = [
            looksAfter({ title: 'Å', hasComeRound: true }),
            looksAfter({ title: 'Bytte batteri', hasComeRound: true }),
        ];

        expect(groupUpkeep(byName).wantsDoing.map(card => card.title)).toEqual([
            'Å',
            'Bytte batteri',
        ]);
    });

    it('should carry the id in the form a command needs', () => {
        expect(groupUpkeep(aHouseholdInAugust).wantsDoing[0].id).toEqual('a2');
    });

    it('should say nothing about how far past anything is', () => {
        // The guard on the whole design. The server sends a boolean so that an item three weeks past
        // and one eight months past are indistinguishable by the time they reach a screen; a card
        // must not carry a magnitude derived here from lastSeenOn and cadence.
        const card = groupUpkeep(aHouseholdInAugust).wantsDoing[0];

        expect(Object.keys(card).sort()).toEqual(['cadence', 'id', 'lastSeenOn', 'title']);
    });
});

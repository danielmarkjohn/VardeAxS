import { describe, expect, it } from 'vitest';

import { groupUpkeep } from '../../upkeepState';
import { looksAfter } from '../given/what_the_house_looks_after';

describe('when splitting what the household looks after and nobody ever recorded doing one', () => {
    it('should hand the view nothing rather than the never sentinel', () => {
        // "Never seen to" arrives as DateOnly.MinValue, which formats as 01.01.0001 and looks like a
        // bug on a card. Resolved here so no component has to know the sentinel exists.
        const [card] = groupUpkeep([
            looksAfter({ lastSeenOn: '0001-01-01', hasNeverBeenSeenTo: true, hasComeRound: true }),
        ]).wantsDoing;

        expect(card.lastSeenOn).toBeUndefined();
    });

    it('should keep a real day when there is one', () => {
        const [card] = groupUpkeep([
            looksAfter({ lastSeenOn: '2025-11-02', hasComeRound: true }),
        ]).wantsDoing;

        expect(card.lastSeenOn).toEqual('2025-11-02');
    });
});

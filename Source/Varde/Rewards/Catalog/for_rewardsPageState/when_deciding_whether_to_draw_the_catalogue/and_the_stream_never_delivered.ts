import { describe, expect, it } from 'vitest';

import { rewardsCatalogGate } from '../../rewardsPageState';

describe('when deciding whether to draw the catalogue and the stream never delivered', () => {
    /*
     * ⚠ The measured defect: «Laster …» was still on /parent/rewards at 45 seconds with the SSE hub
     * blocked — the same permanent wait as the chore catalogue beside it.
     */
    it('should wait while the answer may still be coming', () => {
        expect(
            rewardsCatalogGate({ hasAnswered: false, hasRewards: false, unreachable: false })
        ).toBe('waiting');
    });

    it('should stop waiting and say so once the deadline has passed', () => {
        expect(
            rewardsCatalogGate({ hasAnswered: false, hasRewards: false, unreachable: true })
        ).toBe('noAnswer');
    });

    it('should draw a catalogue the household really has emptied', () => {
        expect(
            rewardsCatalogGate({ hasAnswered: true, hasRewards: false, unreachable: false })
        ).toBe('catalogue');
    });

    it('should draw the catalogue once rewards are in hand', () => {
        expect(
            rewardsCatalogGate({ hasAnswered: true, hasRewards: true, unreachable: false })
        ).toBe('catalogue');
    });

    it('should keep rewards it already holds rather than replacing them with a notice', () => {
        expect(
            rewardsCatalogGate({ hasAnswered: false, hasRewards: true, unreachable: true })
        ).toBe('catalogue');
    });
});

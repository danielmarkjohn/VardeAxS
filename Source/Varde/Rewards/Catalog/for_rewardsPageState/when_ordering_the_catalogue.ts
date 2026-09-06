import { describe, expect, it } from 'vitest';

import { RewardKind } from '../../RewardKind';
import {
    countRewards,
    effectivePrice,
    isPriced,
    orderedRewards,
    rewardKindKey,
    type RewardRowLike,
} from '../rewardsPageState';

const reward = (
    title: string,
    unlocksAt: number,
    isWithdrawn = false,
    kind: RewardKind = RewardKind.experience,
): RewardRowLike => ({ title, kind, price: 40, unlocksAt, isWithdrawn });

describe('when ordering the reward catalogue', () => {
    it('should read as the ladder, lowest level first', () => {
        const ordered = orderedRewards(
            [reward('Kino', 10), reward('Filmkveld', 1), reward('Sykkel', 5)],
            true,
        );

        expect(ordered.map((row) => row.title)).toEqual(['Filmkveld', 'Sykkel', 'Kino']);
    });

    it('should break a tie on the title', () => {
        const ordered = orderedRewards(
            [reward('Skjermtid', 1), reward('Filmkveld', 1)],
            true,
        );
        expect(ordered.map((row) => row.title)).toEqual(['Filmkveld', 'Skjermtid']);
    });

    it('should sink withdrawn rewards below everything still claimable', () => {
        // They stay listed because a claim in someone's history points at one.
        const ordered = orderedRewards(
            [reward('Gone', 1, true), reward('Here', 9)],
            true,
        );
        expect(ordered.map((row) => row.title)).toEqual(['Here', 'Gone']);
    });

    it('should drop withdrawn rewards when they are not wanted', () => {
        const ordered = orderedRewards(
            [reward('Gone', 1, true), reward('Here', 9)],
            false,
        );
        expect(ordered.map((row) => row.title)).toEqual(['Here']);
    });

    it('should not mutate what it was handed', () => {
        const rewards = [reward('B', 2), reward('A', 1)];
        orderedRewards(rewards, true);
        expect(rewards.map((row) => row.title)).toEqual(['B', 'A']);
    });

    it('should count what is claimable separately from what is withdrawn', () => {
        expect(
            countRewards([reward('A', 1), reward('B', 1, true), reward('C', 1)]),
        ).toEqual({ available: 2, withdrawn: 1 });
    });
});

describe('when deciding whether a reward carries a price', () => {
    it('should price an Opplevelse and a Sparemål', () => {
        expect(isPriced(RewardKind.experience)).toBe(true);
        expect(isPriced(RewardKind.savingsGoal)).toBe(true);
    });

    it('should not price Penger', () => {
        // Claiming cash asks for the balance rather than spending a fixed amount of it. A price
        // here would read as a second balance beside the real one, and two balances over one pot of
        // money eventually disagree.
        expect(isPriced(RewardKind.cash)).toBe(false);
    });

    it('should zero what Penger would have cost', () => {
        expect(effectivePrice(RewardKind.cash, 40)).toEqual(0);
    });

    it('should keep what an Opplevelse costs', () => {
        expect(effectivePrice(RewardKind.experience, 40)).toEqual(40);
    });

    it('should never show a negative price', () => {
        expect(effectivePrice(RewardKind.experience, -5)).toEqual(0);
    });
});

describe('when labelling a reward kind', () => {
    it('should name each kind', () => {
        expect(rewardKindKey(RewardKind.cash)).toEqual('cash');
        expect(rewardKindKey(RewardKind.experience)).toEqual('experience');
        expect(rewardKindKey(RewardKind.savingsGoal)).toEqual('savingsGoal');
    });

    it('should fall back to the unpriced kind for a value nobody planned for', () => {
        expect(rewardKindKey(RewardKind.none)).toEqual('cash');
    });
});

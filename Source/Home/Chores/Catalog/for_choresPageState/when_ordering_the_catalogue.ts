import { describe, expect, it } from 'vitest';

import { ChoreKind } from '../../ChoreKind';
import {
    canPay,
    countChores,
    effectiveReward,
    isUnassigned,
    orderedChores,
    unsetMemberId,
    type ChoreRowLike,
} from '../choresPageState';

const chore = (
    title: string,
    unlocksAt: number,
    isRetired = false,
    kind: ChoreKind = ChoreKind.oppdrag
): ChoreRowLike => ({
    title,
    kind,
    unlocksAt,
    reward: 6,
    experience: 18,
    schedule: 127,
    isRetired,
});

describe('when ordering the chore catalogue', () => {
    it('should read as the unlock ladder, lowest level first', () => {
        // The order a parent scaling work to a growing child thinks in.
        const ordered = orderedChores(
            [chore('Vaske bilen', 10), chore('Sortere sokker', 1), chore('Støvsuge stua', 5)],
            true
        );

        expect(ordered.map(row => row.title)).toEqual([
            'Sortere sokker',
            'Støvsuge stua',
            'Vaske bilen',
        ]);
    });

    it('should break a tie on the title', () => {
        const ordered = orderedChores([chore('Vaske opp', 1), chore('Bre senga', 1)], true);
        expect(ordered.map(row => row.title)).toEqual(['Bre senga', 'Vaske opp']);
    });

    it('should sink retired chores below everything still on the board', () => {
        // They stay listed to explain why something stopped appearing — but never above what is
        // still expected today.
        const ordered = orderedChores(
            [chore('Old one', 1, true), chore('Current one', 9)],
            true
        );

        expect(ordered.map(row => row.title)).toEqual(['Current one', 'Old one']);
    });

    it('should drop retired chores when they are not wanted', () => {
        const ordered = orderedChores([chore('Old one', 1, true), chore('Current one', 9)], false);
        expect(ordered.map(row => row.title)).toEqual(['Current one']);
    });

    it('should not mutate what it was handed', () => {
        const chores = [chore('B', 2), chore('A', 1)];
        orderedChores(chores, true);
        expect(chores.map(row => row.title)).toEqual(['B', 'A']);
    });

    it('should count what is on the board separately from what is retired', () => {
        expect(countChores([chore('A', 1), chore('B', 1, true), chore('C', 1)])).toEqual({
            active: 2,
            retired: 1,
        });
    });
});

describe('when deciding whether a chore may carry money', () => {
    it('should let an Oppdrag pay', () => {
        expect(canPay(ChoreKind.oppdrag)).toBe(true);
    });

    it('should not let a Plikt pay', () => {
        // The whole point of the distinction: belonging to a family is not a series of paid
        // transactions. The server rejects a paying Plikt outright; this is what stops the form
        // offering one in the first place.
        expect(canPay(ChoreKind.plikt)).toBe(false);
    });

    it('should not let an unchosen kind pay', () => {
        expect(canPay(ChoreKind.none)).toBe(false);
    });

    it('should zero what a Plikt would have paid', () => {
        expect(effectiveReward(ChoreKind.plikt, 25)).toEqual(0);
    });

    it('should keep what an Oppdrag pays', () => {
        expect(effectiveReward(ChoreKind.oppdrag, 25)).toEqual(25);
    });

    it('should never show a negative reward', () => {
        expect(effectiveReward(ChoreKind.oppdrag, -5)).toEqual(0);
    });
});

describe('when reading who a chore belongs to', () => {
    it('should treat the unset sentinel as open to anyone', () => {
        expect(isUnassigned(unsetMemberId)).toBe(true);
    });

    it('should treat an upper-case sentinel as open to anyone', () => {
        expect(isUnassigned(unsetMemberId.toUpperCase())).toBe(true);
    });

    it('should treat a missing value as open to anyone', () => {
        expect(isUnassigned(undefined)).toBe(true);
        expect(isUnassigned('')).toBe(true);
    });

    it('should treat a real member id as assigned', () => {
        expect(isUnassigned('11111111-1111-1111-1111-111111111111')).toBe(false);
    });
});

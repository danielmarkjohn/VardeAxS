import { describe, expect, it } from 'vitest';

import { accountFor, retryable } from '../../payoutQueueState';
import { attempted } from '../given/the_household_on_payday';

/*
 * The case the screen exists to get right. A household LAN drops a request mid-batch, or the server
 * throws after the append. Both arrive at the browser as the same failed result with no verdict on
 * them, so whether Emily's kroner were recorded is genuinely unknown — and a one-tap retry over an
 * unknown is a coin flip with a seven-year-old's pocket money.
 */

const aSaturdayThatLostOne = [
    attempted('Emily', 90, 'unrecorded', ['Error during server call: TypeError: Failed to fetch']),
    attempted('Oskar', 10, 'recorded'),
];

describe('when settling everyone and one settlement never came back', () => {
    const account = accountFor(aSaturdayThatLostOne);

    it('should keep it apart from the ones the server declined', () => {
        // Refused means "the server said no and appended nothing". This one has no answer at all, and
        // treating the two the same is exactly how the same coins get handed over twice.
        expect(account.refused).toEqual([]);
        expect(account.unrecorded.map(settlement => settlement.name)).toEqual(['Emily']);
    });

    it('should still record the one that did land', () => {
        expect(account.recorded.map(settlement => settlement.name)).toEqual(['Oskar']);
    });

    it('should count only the settlement it is sure of', () => {
        expect(account.recordedTotal).toEqual(10);
    });

    it('should flag that a person has to look at it', () => {
        expect(account.needsAttention).toBe(true);
        expect(account.everythingWasRecorded).toBe(false);
    });

    it('should offer no retry for it', () => {
        // The whole point. A retry may only cover members the server explicitly declined before
        // reaching the handler; an unknown is named on screen and left to a person deciding with the
        // refreshed balance in front of them.
        expect(retryable(aSaturdayThatLostOne)).toEqual([]);
    });

    it('should offer no retry even when a refused member is sitting beside it', () => {
        const mixed = [
            ...aSaturdayThatLostOne,
            attempted('Mamma', 50, 'refused', ['That is more than is owed.']),
        ];
        expect(retryable(mixed).map(settlement => settlement.name)).toEqual(['Mamma']);
    });
});

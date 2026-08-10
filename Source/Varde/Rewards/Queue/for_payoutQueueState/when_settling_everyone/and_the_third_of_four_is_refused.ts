import { describe, expect, it } from 'vitest';

import { accountFor, classifySettlement, retryable } from '../../payoutQueueState';
import { attempted } from '../given/the_household_on_payday';

/*
 * A payday is N separate commands on N separate streams, so "it failed" is never true of the batch.
 * These specs pin what a parent is told when only some of it landed, and — the part that costs real
 * money if it is wrong — which members a retry is allowed to touch.
 */

const aSaturdayWhereOneWasRefused = [
    attempted('Emily', 90, 'recorded'),
    attempted('Oskar', 10, 'recorded'),
    attempted('Mamma', 50, 'refused', ['That is more than is owed.']),
];

describe('when settling everyone and the third of four is refused', () => {
    const account = accountFor(aSaturdayWhereOneWasRefused);

    it('should keep the settlements that landed', () => {
        expect(account.recorded.map(settlement => settlement.name)).toEqual(['Emily', 'Oskar']);
    });

    it('should name the one that did not', () => {
        expect(account.refused.map(settlement => settlement.name)).toEqual(['Mamma']);
    });

    it('should carry the server’s own words about it', () => {
        // Never reworded and never classified here — the server answers in the household's language.
        expect(account.refused[0].problems).toEqual(['That is more than is owed.']);
    });

    it('should total only what was actually recorded', () => {
        expect(account.recordedTotal).toEqual(100);
    });

    it('should not report the payday as having gone through', () => {
        expect(account.everythingWasRecorded).toBe(false);
    });

    it('should say somebody still needs looking at', () => {
        expect(account.needsAttention).toBe(true);
    });

    it('should offer a retry covering the refused member only', () => {
        // Re-sending a recorded settlement appends a second RewardSettled and the app then believes a
        // parent handed over twice what they did. PayOut carries no idempotency key.
        expect(retryable(aSaturdayWhereOneWasRefused).map(settlement => settlement.name)).toEqual([
            'Mamma',
        ]);
    });
});

describe('when settling everyone and every one of them is recorded', () => {
    const account = accountFor([attempted('Emily', 90, 'recorded'), attempted('Oskar', 10, 'recorded')]);

    it('should say so', () => {
        expect(account.everythingWasRecorded).toBe(true);
    });

    it('should leave nobody needing attention', () => {
        expect(account.needsAttention).toBe(false);
    });

    it('should offer no retry at all', () => {
        expect(retryable([attempted('Emily', 90, 'recorded')])).toEqual([]);
    });
});

describe('when settling everyone and nothing was attempted', () => {
    const account = accountFor([]);

    it('should be empty rather than complete', () => {
        expect(account.isEmpty).toBe(true);
        expect(account.everythingWasRecorded).toBe(false);
    });

    it('should total nothing', () => {
        expect(account.recordedTotal).toEqual(0);
    });
});

describe('when reading what a command came back with', () => {
    it('should call an accepted command recorded', () => {
        expect(
            classifySettlement({
                isSuccess: true,
                isAuthorized: true,
                isValid: true,
                validationResults: [],
            })
        ).toEqual('recorded');
    });

    it('should call a validation failure refused, because nothing was appended', () => {
        // Validation runs ahead of the handler, so PayOut.Handle was never reached.
        expect(
            classifySettlement({
                isSuccess: false,
                isAuthorized: true,
                isValid: false,
                validationResults: [{ message: 'That is more than is owed.' }],
            })
        ).toEqual('refused');
    });

    it('should call an unauthorized command refused for the same reason', () => {
        expect(
            classifySettlement({
                isSuccess: false,
                isAuthorized: false,
                isValid: true,
                validationResults: [],
            })
        ).toEqual('refused');
    });

    it('should refuse to guess when the command came back with no verdict', () => {
        // Arc catches a transport failure and hands it back as an ordinary failed result, so a home
        // LAN that dropped and a server that threw after appending are the same object here.
        expect(
            classifySettlement({
                isSuccess: false,
                isAuthorized: true,
                isValid: true,
                validationResults: [],
            })
        ).toEqual('unrecorded');
    });
});

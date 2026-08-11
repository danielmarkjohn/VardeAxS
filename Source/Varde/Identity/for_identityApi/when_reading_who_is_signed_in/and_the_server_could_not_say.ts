import { describe, expect, it } from 'vitest';

import { readCurrentMemberOutcome } from '../../identityApi';

/*
 * The distinction this whole file exists for, and the one that cost a household a signed-out wall
 * tablet: a server that could not answer is not a household with nobody in it.
 *
 * Every status below reached a real browser as `undefined` — the same value `200 null` produces —
 * so a signed-in parent was dropped onto the member picker by a two-second event-store reconnect,
 * and stayed there. The picker reads «Ingen bor her ennå» in that window, which is this project's
 * documented symptom for talking to the wrong database. A frightening, confident, wrong sentence,
 * produced by one `response.ok ? … : undefined`.
 */
describe('when reading who is signed in and the server could not say', () => {
    it('should not claim anybody is signed in when the event store is reconnecting', () => {
        expect(readCurrentMemberOutcome(503, undefined)).toEqual({ kind: 'unknown' });
    });

    it('should not claim anybody is signed in when the endpoint threw', () => {
        expect(readCurrentMemberOutcome(500, undefined)).toEqual({ kind: 'unknown' });
    });

    it('should not read a gateway failure as an empty household', () => {
        expect(readCurrentMemberOutcome(502, undefined)).toEqual({ kind: 'unknown' });
    });

    /*
     * A `503` may carry a body — a proxy's own error page, a JSON envelope somebody adds later.
     * Whatever it is, the status has already settled the question, and a body that happens to be
     * member-shaped must not be able to sign anybody in.
     */
    it('should ignore whatever a refusal carried in its body', () => {
        const body = { memberId: '6f3b0b8e-6f1c-4b2f-9a01-8f0e2a1d4c55', name: 'Pappa' };
        expect(readCurrentMemberOutcome(503, body)).toEqual({ kind: 'unknown' });
    });
});

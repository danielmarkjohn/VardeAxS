import { describe, expect, it } from 'vitest';

import strings from 'Strings';

import { readSignInOutcome } from '../../identityApi';

describe('when reading a sign-in outcome and the attempt was refused', () => {
    it('should read a 401 as a wrong PIN', () => {
        const outcome = readSignInOutcome(401, { message: 'Den PIN-koden stemte ikke.' });

        expect(outcome.kind).toBe('wrong-pin');
    });

    it('should read a 429 as a lockout rather than as another wrong PIN', () => {
        const outcome = readSignInOutcome(429, { message: 'For mange forsøk. Prøv igjen om 5 minutter.' });

        expect(outcome.kind).toBe('locked-out');
    });

    it("should prefer the server's own message, because only it knows how long is left", () => {
        const outcome = readSignInOutcome(429, { message: 'Prøv igjen om 5 minutter.' });

        expect(outcome.kind === 'locked-out' && outcome.message).toBe('Prøv igjen om 5 minutter.');
    });

    it('should fall back to our own words when the server sent none', () => {
        expect(readSignInOutcome(401, undefined)).toEqual({
            kind: 'wrong-pin',
            message: strings.identity.signIn.wrongPin,
        });
        expect(readSignInOutcome(429, {})).toEqual({
            kind: 'locked-out',
            message: strings.identity.signIn.lockedOut,
        });
    });

    it('should treat anything else as the server being unreachable', () => {
        expect(readSignInOutcome(500, undefined)).toEqual({
            kind: 'unavailable',
            message: strings.identity.signIn.unavailable,
        });
    });
});

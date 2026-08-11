import { describe, expect, it } from 'vitest';

import { buildTomorrow } from '../../tomorrowState';
import { aTomorrow } from '../given/aTomorrow';

/*
 * ⚠ The rule this file owns: a day the household has announced something about is never bare.
 *
 * «Vi er på hytta i morgen» is the whole answer to what tomorrow is. A screen that counted only
 * appointments and dishes would draw «I morgen er en helt vanlig dag» over it — discarding the most
 * useful sentence it had, and saying something false while it did.
 */
describe('when building tomorrow and the household announced something about the day', () => {
    const day = buildTomorrow(
        aTomorrow({ isPeriodInForce: true, periodName: 'Hytta' })
    );

    it('should carry the family own word for it', () => {
        expect(day.period).toBe('Hytta');
    });

    it('should not call an announced day an ordinary one', () => {
        expect(day.isBare).toBe(false);
    });
});

describe('when building tomorrow and nothing was announced about it', () => {
    const day = buildTomorrow(aTomorrow());

    it('should have no word for the day', () => {
        expect(day.period).toBeUndefined();
    });

    it('should call it an ordinary day', () => {
        expect(day.isBare).toBe(true);
    });
});

/*
 * Both halves are required, and each of these is a way the pair can disagree.
 *
 * A banner with no text in it reads as a rendering fault rather than as a statement, so a word that
 * arrives empty draws nothing — and a word that arrives while the server says no period is in force
 * is the server contradicting itself, where the flag is the half that was decided by
 * `Periods.InForceOn` and is therefore the half to believe.
 */
describe('when building tomorrow and the announcement and its word disagree', () => {
    it('should draw no banner for an announced day whose word came through empty', () => {
        expect(buildTomorrow(aTomorrow({ isPeriodInForce: true, periodName: '  ' })).period)
            .toBeUndefined();
    });

    it('should draw no banner for a word left behind on an ordinary day', () => {
        expect(buildTomorrow(aTomorrow({ isPeriodInForce: false, periodName: 'Påske' })).period)
            .toBeUndefined();
    });
});

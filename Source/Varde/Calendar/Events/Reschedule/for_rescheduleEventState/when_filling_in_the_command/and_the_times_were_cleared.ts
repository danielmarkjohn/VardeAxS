import { describe, expect, it } from 'vitest';

import { canMove, toMoveValues, type MoveDraft } from '../../rescheduleEventState';

const aDraft = (overrides: Partial<MoveDraft> = {}): MoveDraft => ({
    day: '2026-08-18',
    startsAt: '14:30',
    endsAt: '15:00',
    ...overrides,
});

describe('when filling in the command and the times were cleared', () => {
    const values = toMoveValues(aDraft({ startsAt: '', endsAt: '' }));

    it('should send the day it moves to', () => {
        expect(values.on).toBe('2026-08-18');
    });

    /*
     * Dropped rather than sent as 00:00, because the unset TimeOnly IS 00:00 and the backend derives
     * isAllDay from both times being it. `undefined` here is the caller's instruction to send the
     * sentinel; the command property is not nullable, because no event property in this module is.
     */
    it('should turn a cleared start into no time at all', () => {
        expect(values.startsAt).toBeUndefined();
    });

    it('should turn a cleared end into no time at all', () => {
        expect(values.endsAt).toBeUndefined();
    });
});

describe('when filling in the command and an end was left without a start', () => {
    const values = toMoveValues(aDraft({ startsAt: '', endsAt: '16:00' }));

    /*
     * An entry that finishes without starting is not a thing, and the server refuses it by name.
     * Dropping it here means the household is not told off for a state the form let them reach.
     */
    it('should drop the orphaned end rather than posting it', () => {
        expect(values.endsAt).toBeUndefined();
    });
});

describe('when filling in the command and both times were given', () => {
    const values = toMoveValues(aDraft());

    it('should send the start', () => {
        expect(values.startsAt).toBe('14:30');
    });

    it('should send the end', () => {
        expect(values.endsAt).toBe('15:00');
    });
});

describe('when deciding whether the form can be sent', () => {
    it('should be live once there is a day', () => {
        expect(canMove(aDraft())).toBe(true);
    });

    /*
     * The one thing gated in the browser, and it is an affordance rather than a rule. `@cratis/arc`
     * runs the generated validators before the HTTP call and answers in English from inside the
     * package, which the localized server message never gets to replace. Keeping the control dead
     * while the day is blank means that message can never be the thing a household reads.
     */
    it('should stay dead while there is no day', () => {
        expect(canMove(aDraft({ day: '' }))).toBe(false);
    });

    it('should not count whitespace as a day', () => {
        expect(canMove(aDraft({ day: '   ' }))).toBe(false);
    });
});

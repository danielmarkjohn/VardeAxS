import { describe, expect, it } from 'vitest';

import {
    canWriteDown,
    emptyUpkeepDraft,
    lastSeenOnToSend,
    neverSeenTo,
} from '../../upkeepState';

const theSmokeAlarm = {
    ...emptyUpkeepDraft,
    title: 'Bytte batteri i røykvarsleren',
    cadence: 12,
};

describe('when putting the form on the wire and nobody remembers the last time', () => {
    it('should send the never sentinel rather than leaving the field out', () => {
        expect(lastSeenOnToSend(theSmokeAlarm)).toBe(neverSeenTo);
    });

    it('should send a real day when one was chosen', () => {
        expect(lastSeenOnToSend({ ...theSmokeAlarm, lastSeenOn: '2025-11-02' })).toBe('2025-11-02');
    });

    it('should not send a half-typed day', () => {
        // A native date input hands back partial values while somebody is still typing, and those
        // reach the server as an unparseable date and earn a refusal about a request nobody made.
        expect(lastSeenOnToSend({ ...theSmokeAlarm, lastSeenOn: '2026-08' })).toBe(neverSeenTo);
        expect(lastSeenOnToSend({ ...theSmokeAlarm, lastSeenOn: '2026' })).toBe(neverSeenTo);
        expect(lastSeenOnToSend({ ...theSmokeAlarm, lastSeenOn: 'not a day' })).toBe(neverSeenTo);
    });

    it('should let the form be sent without a day at all', () => {
        // The D12 rule. "When was it last done" is optional on the server, so the Save button must
        // not wait for it - a form that does makes an optional field compulsory in the only place a
        // person can see.
        expect(canWriteDown(theSmokeAlarm)).toBe(true);
    });

    it('should wait for the two things the server does require', () => {
        expect(canWriteDown(emptyUpkeepDraft)).toBe(false);
        expect(canWriteDown({ ...emptyUpkeepDraft, title: 'Snu madrassen' })).toBe(false);
        expect(canWriteDown({ ...emptyUpkeepDraft, cadence: 6 })).toBe(false);
    });

    it('should not accept a name that is only spaces', () => {
        expect(canWriteDown({ ...theSmokeAlarm, title: '   ' })).toBe(false);
    });
});

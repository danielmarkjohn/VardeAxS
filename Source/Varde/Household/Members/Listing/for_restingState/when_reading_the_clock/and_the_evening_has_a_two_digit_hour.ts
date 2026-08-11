import { describe, expect, it } from 'vitest';

import { readClock } from '../../restingState';

describe('when reading the clock and the evening has a two digit hour', () => {
    const reading = readClock(new Date(2026, 7, 11, 21, 47, 13), 'no');

    it('should write the time as the wall reads one', () => {
        expect(reading.time).toBe('21:47');
    });

    it('should drop the seconds rather than round with them', () => {
        // 21:47:59 and 21:47:00 are the same minute and must paint identically; a clock that
        // rounded up would show 21:48 for the last half of every minute.
        expect(readClock(new Date(2026, 7, 11, 21, 47, 59, 999), 'no').time).toBe('21:47');
    });

    it('should write the day out in the language on screen', () => {
        expect(reading.date).toBe('tirsdag 11. august');
    });

    it('should follow the language toggle for the date', () => {
        expect(readClock(new Date(2026, 7, 11, 21, 47), 'en').date).toBe('Tuesday 11 August');
    });

    it('should never follow the language toggle for the hour', () => {
        // The hour cycle is a property of the kitchen, not of the language. A household that has
        // never written a time as "9:47 PM" must not be shown one because somebody flipped the app
        // into English to read a validation message.
        expect(readClock(new Date(2026, 7, 11, 21, 47), 'en').time).toBe('21:47');
    });

    it('should carry the machine form of the same day', () => {
        expect(reading.machineDate).toBe('2026-08-11');
    });
});

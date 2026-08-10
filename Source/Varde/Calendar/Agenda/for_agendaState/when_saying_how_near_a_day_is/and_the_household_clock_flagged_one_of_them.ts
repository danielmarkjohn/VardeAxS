import { describe, expect, it } from 'vitest';

import { buildAgenda } from '../../agendaState';
import { aDay, anEvent } from '../given/days';

describe('when saying how near a day is and the household clock flagged one of them', () => {
    const days = buildAgenda({
        days: [
            aDay({ date: { year: 2026, month: 8, day: 10 }, isToday: true, events: [anEvent()] }),
            aDay({ date: { year: 2026, month: 8, day: 11 }, events: [anEvent()] }),
            aDay({ date: { year: 2026, month: 8, day: 12 }, events: [anEvent()] }),
        ],
    });

    it('should call the flagged day today', () => {
        expect(days[0].relation).toBe('today');
    });

    it('should call the day after it tomorrow', () => {
        expect(days[1].relation).toBe('tomorrow');
    });

    it('should give every day after that its own date rather than a word', () => {
        expect(days[2].relation).toBe('later');
    });
});

describe('when saying how near a day is and the span holds no today at all', () => {
    const days = buildAgenda({
        days: [
            aDay({ date: { year: 2026, month: 9, day: 7 }, events: [anEvent()] }),
            aDay({ date: { year: 2026, month: 9, day: 8 }, events: [anEvent()] }),
        ],
    });

    it('should not promote the first day of a future week to today', () => {
        expect(days[0].relation).toBe('later');
    });

    it('should not call the second day tomorrow either', () => {
        expect(days[1].relation).toBe('later');
    });
});

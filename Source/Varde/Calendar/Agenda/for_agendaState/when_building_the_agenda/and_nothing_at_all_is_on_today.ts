import { describe, expect, it } from 'vitest';

import { buildAgenda, isAgendaBare } from '../../agendaState';
import { aDay, anEvent } from '../given/days';

describe('when building the agenda and nothing at all is on today', () => {
    const days = buildAgenda({
        days: [
            aDay({ date: { year: 2026, month: 8, day: 10 }, isToday: true }),
            aDay({ date: { year: 2026, month: 8, day: 11 } }),
            aDay({ date: { year: 2026, month: 8, day: 12 }, events: [anEvent()] }),
            aDay({ date: { year: 2026, month: 8, day: 13 } }),
        ],
    });

    it('should still draw today, because a free day is an answer and not a failure to load', () => {
        expect(days.map(day => day.date?.day)).toContain(10);
    });

    it('should say that today is bare rather than hiding it', () => {
        expect(days.find(day => day.relation === 'today')?.isBare).toBe(true);
    });

    it('should drop the later days that have nothing on them', () => {
        expect(days.map(day => day.date?.day)).toEqual([10, 12]);
    });

    it('should not call the whole agenda bare while one day still holds something', () => {
        expect(isAgendaBare(days)).toBe(false);
    });
});

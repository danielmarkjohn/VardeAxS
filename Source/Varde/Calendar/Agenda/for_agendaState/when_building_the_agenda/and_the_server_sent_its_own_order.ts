import { describe, expect, it } from 'vitest';

import { buildAgenda, isAgendaBare } from '../../agendaState';
import { aDay, aTask, anEvent } from '../given/days';

describe('when building the agenda and the server sent its own order', () => {
    // Longest overdue first is what `AgendaTask` documents, and it is not alphabetical: sorting
    // these three by title would put the bins in the middle and the leak last.
    const days = buildAgenda({
        days: [
            aDay({
                isToday: true,
                events: [anEvent({ title: 'Tannlege' }), anEvent({ title: 'Svømming' })],
                tasks: [
                    aTask({ title: 'Vanne plantene', isOverdue: true }),
                    aTask({ title: 'Sette ut søpla', isOverdue: true }),
                    aTask({ title: 'Fikse lekkasjen' }),
                ],
            }),
        ],
    });

    it('should leave the entries in the reading order they arrived in', () => {
        expect(days[0].events.map(event => event.title)).toEqual(['Tannlege', 'Svømming']);
    });

    it('should leave the tasks longest overdue first rather than sorting them', () => {
        expect(days[0].tasks.map(task => task.title)).toEqual([
            'Vanne plantene',
            'Sette ut søpla',
            'Fikse lekkasjen',
        ]);
    });

    it('should read overdue off the server rather than deciding it here', () => {
        expect(days[0].tasks.map(task => task.isOverdue)).toEqual([true, true, false]);
    });
});

describe('when building the agenda and every day in the span is empty', () => {
    const days = buildAgenda({
        days: [
            aDay({ date: { year: 2026, month: 8, day: 10 }, isToday: true }),
            aDay({ date: { year: 2026, month: 8, day: 11 } }),
        ],
    });

    it('should report the whole agenda as bare', () => {
        expect(isAgendaBare(days)).toBe(true);
    });
});

describe('when building the agenda and the query has not answered yet', () => {
    it('should hand back no days rather than throwing', () => {
        expect(buildAgenda(undefined)).toEqual([]);
    });

    it('should survive an agenda whose days never arrived', () => {
        expect(buildAgenda({})).toEqual([]);
    });
});

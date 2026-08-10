import { describe, expect, it } from 'vitest';

import { buildAgenda } from '../../agendaState';
import { aDay, aMeal, aTask, anEvent } from '../given/days';

describe('when building the agenda and a day holds an entry, a meal and a task', () => {
    const dentist = anEvent({ title: 'Tannlege' });
    const gratin = aMeal({ name: 'Fiskegrateng' });
    const bins = aTask({ title: 'Sette ut søpla' });

    const [tuesday] = buildAgenda({
        days: [aDay({ isToday: true, events: [dentist], meals: [gratin], tasks: [bins] })],
    });

    it('should keep where we have to be in its own group', () => {
        expect(tuesday.events.map(event => event.title)).toEqual(['Tannlege']);
    });

    it('should keep what we are eating in its own group', () => {
        expect(tuesday.meals.map(meal => meal.name)).toEqual(['Fiskegrateng']);
    });

    it('should keep what we said we would do in its own group', () => {
        expect(tuesday.tasks.map(task => task.title)).toEqual(['Sette ut søpla']);
    });

    it('should not let a meal or a task leak into the entries group', () => {
        expect(tuesday.events).toHaveLength(1);
        expect(tuesday.events).not.toContain(gratin);
        expect(tuesday.events).not.toContain(bins);
    });

    it('should not report a day with three things on it as bare', () => {
        expect(tuesday.isBare).toBe(false);
    });
});

import { describe, expect, it } from 'vitest';

import { buildTomorrow } from '../../tomorrowState';
import { aDish, aTomorrow, anEntry } from '../given/aTomorrow';

describe('when building tomorrow and the day holds appointments and a dinner', () => {
    const day = buildTomorrow(
        aTomorrow({
            events: [anEntry('Svømming'), anEntry('Planleggingsdag')],
            meals: [aDish('Taco')],
        })
    );

    // The server's order, preserved exactly. `Occurrences.Ordered` puts all-day entries first
    // because they are context for everything under them, and re-sorting here would discard an
    // ordering the backend computed deliberately for one that merely looked tidy.
    it('should keep the order the house sent them in', () => {
        expect(day.events.map(event => event.title)).toEqual(['Svømming', 'Planleggingsdag']);
    });

    it('should keep the meals apart from the appointments', () => {
        expect(day.meals.map(meal => meal.name)).toEqual(['Taco']);
    });

    it('should not call a day with things on it an ordinary one', () => {
        expect(day.isBare).toBe(false);
    });
});

/*
 * ⚠ The note is what has to be in the bag, and it reaches the screen or the screen is decoration.
 *
 * `EventRow` draws the location and not the note — right for the agenda, the week grid and the
 * upcoming strip, and wrong for the one surface somebody opens the night before. On the first run
 * against real seed data «Ta med drikkeflaske og leggbeskyttere» was on the wire under tomorrow's
 * football training and drawn by nothing at all, which would have made this the screen that answers
 * the question it was proposed to answer everywhere except where it counts.
 */
describe('when building tomorrow and an entry says what to bring', () => {
    const day = buildTomorrow(
        aTomorrow({
            events: [anEntry('Fotballtrening', 'Ta med drikkeflaske og leggbeskyttere')],
        })
    );

    it('should carry what goes in the bag through to the screen', () => {
        expect(day.events[0]?.notes).toBe('Ta med drikkeflaske og leggbeskyttere');
    });
});

describe('when building tomorrow and nothing has to be brought', () => {
    const day = buildTomorrow(aTomorrow({ events: [anEntry('Tannlege')] }));

    it('should leave the note empty rather than inventing one', () => {
        expect(day.events[0]?.notes).toBe('');
    });
});

describe('when building tomorrow and only dinner is written down', () => {
    const day = buildTomorrow(aTomorrow({ meals: [aDish('Fiskegrateng')] }));

    it('should still count the day as having something on it', () => {
        expect(day.isBare).toBe(false);
    });
});

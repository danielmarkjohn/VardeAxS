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

describe('when building tomorrow and only dinner is written down', () => {
    const day = buildTomorrow(aTomorrow({ meals: [aDish('Fiskegrateng')] }));

    it('should still count the day as having something on it', () => {
        expect(day.isBare).toBe(false);
    });
});

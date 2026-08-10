import { describe, expect, it } from 'vitest';

import {
    formatHour,
    hasUnsavedQuietHours,
    hourChoices,
    quietWindowOf,
    wrapsMidnight,
} from '../../notificationSettingsState';
import { theDefaultNight } from '../given/settings';

describe('when showing when the house is quiet and the window runs over midnight', () => {
    const night = quietWindowOf(theDefaultNight);

    it('should read the household default as a real window', () => {
        expect(night).toEqual({ from: 21, until: 7 });
    });

    it('should say the window carries on into the next day', () => {
        expect(wrapsMidnight({ from: 21, until: 7 })).toBe(true);
    });

    it('should say nothing about midnight for a window inside one day', () => {
        expect(wrapsMidnight({ from: 13, until: 15 })).toBe(false);
    });

    it('should write both ends as whole hours on a twenty-four hour clock', () => {
        expect(formatHour(21)).toBe('21:00');
        expect(formatHour(7)).toBe('07:00');
        expect(formatHour(0)).toBe('00:00');
    });

    it('should offer every hour of the day and no more', () => {
        const choices = hourChoices();

        expect(choices).toHaveLength(24);
        expect(choices[0]).toEqual({ value: 0, label: '00:00' });
        expect(choices[23]).toEqual({ value: 23, label: '23:00' });
    });

    it('should have nothing to save while the pickers hold the window in force', () => {
        expect(hasUnsavedQuietHours({ from: 21, until: 7 }, { from: 21, until: 7 })).toBe(false);
    });

    it('should have something to save once either end has moved', () => {
        expect(hasUnsavedQuietHours({ from: 20, until: 7 }, { from: 21, until: 7 })).toBe(true);
        expect(hasUnsavedQuietHours({ from: 21, until: 8 }, { from: 21, until: 7 })).toBe(true);
    });
});

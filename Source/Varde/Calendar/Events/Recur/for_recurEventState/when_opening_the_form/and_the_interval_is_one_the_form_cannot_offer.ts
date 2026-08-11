import { describe, expect, it } from 'vitest';

import { Weekdays } from '../../../../../Chores/Weekdays';
import { repeatDraftFrom, toRepeatValues } from '../../recurEventState';

describe('when opening the form and the interval is one the form cannot offer', () => {
    const draft = repeatDraftFrom({
        repeatsOn: Weekdays.monday,
        repeatsEvery: 3,
        repeatsUntil: '9999-12-31',
    });

    /*
     * Neither form in this application can produce a three-week interval — both offer every week and
     * every other week only — but `WeekInterval` allows any interval up to 52, the iCalendar export
     * writes it faithfully, and a household's data outlives the form that wrote it.
     *
     * Folding it into "every other week" would be a silent rewrite of a rule nobody asked to change:
     * the household opens the form to add a Thursday and the three-week interval quietly becomes a
     * fortnightly one on save. So the choice reports itself honestly and the interval rides along
     * untouched.
     */
    it('should say what it actually is rather than the nearest offer', () => {
        expect(draft.repeat).toBe('everyNWeeks');
    });

    it('should carry the interval through unchanged', () => {
        expect(draft.everyWeeks).toBe(3);
    });

    it('should post the same interval back when nothing was touched', () => {
        expect(toRepeatValues(draft).repeatsEvery).toBe(3);
    });
});

describe('when opening the form and the stored interval is nonsense', () => {
    /*
     * Zero is not a repeat every no weeks; it is a field that never got written. The read has to be
     * total — a calendar that renders an entry as weekly is wrong in a way somebody can see and fix,
     * one that throws while drawing the entry screen is not.
     */
    it('should read a zero interval as every week', () => {
        const draft = repeatDraftFrom({
            repeatsOn: Weekdays.friday,
            repeatsEvery: 0,
            repeatsUntil: '9999-12-31',
        });

        expect(draft.repeat).toBe('everyWeek');
        expect(draft.everyWeeks).toBe(1);
    });

    it('should never come back with an interval below one', () => {
        const draft = repeatDraftFrom({
            repeatsOn: Weekdays.friday,
            repeatsEvery: -4,
            repeatsUntil: '9999-12-31',
        });

        expect(draft.everyWeeks).toBe(1);
        expect(toRepeatValues(draft).repeatsEvery).toBe(1);
    });
});

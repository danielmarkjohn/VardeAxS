import { describe, expect, it } from 'vitest';

import { Weekdays } from '../../../../../Chores/Weekdays';
import { isUnchanged, toRepeatValues, type RepeatDraft } from '../../recurEventState';

const aDraft = (overrides: Partial<RepeatDraft> = {}): RepeatDraft => ({
    repeat: 'everyWeek',
    everyWeeks: 1,
    repeatDays: Weekdays.tuesday | Weekdays.thursday,
    repeatUntil: '',
    ...overrides,
});

describe('when filling in the command and the repeat is turned off', () => {
    const values = toRepeatValues(aDraft({ repeat: 'never' }));

    /*
     * `Weekdays.none` with an interval of one is the only way to stop a repeat, and it is
     * deliberately the same command rather than a second verb. It works because the recurrence is a
     * bit test: a mask of nothing tests false on every day, so the entry falls back to its own day.
     */
    it('should clear the day mask', () => {
        expect(values.repeatsOn).toBe(Weekdays.none);
    });

    it('should send an interval of one', () => {
        expect(values.repeatsEvery).toBe(1);
    });

    /*
     * Sent as the sentinel rather than left as whatever was in the box. A real end date on a rule
     * that no longer repeats leaves the entry carrying an end for a repeat that does not exist —
     * harmless today, because OccursOn never reaches the end date with an empty mask, and exactly
     * the sort of inconsistent stored state that stops being harmless the moment somebody writes a
     * surface reading the three fields separately.
     */
    it('should send the forever sentinel rather than a stale end date', () => {
        expect(toRepeatValues(aDraft({ repeat: 'never', repeatUntil: '2026-06-19' })).repeatsUntil)
            .toBe('9999-12-31');
    });
});

describe('when filling in the command and the repeat is on', () => {
    it('should send the mask the household ticked', () => {
        expect(toRepeatValues(aDraft()).repeatsOn).toBe(10);
    });

    it('should send two weeks for every other week', () => {
        expect(toRepeatValues(aDraft({ repeat: 'everyOtherWeek' })).repeatsEvery).toBe(2);
    });

    it('should send the forever sentinel when no end was given', () => {
        expect(toRepeatValues(aDraft()).repeatsUntil).toBe('9999-12-31');
    });

    it('should send the end date when one was given', () => {
        expect(toRepeatValues(aDraft({ repeatUntil: '2026-06-19' })).repeatsUntil).toBe(
            '2026-06-19'
        );
    });
});

describe('when deciding whether the pattern actually changed', () => {
    const opened = aDraft();

    it('should report that nothing changed when nothing was touched', () => {
        expect(isUnchanged({ ...opened }, opened)).toBe(true);
    });

    it('should notice a day being added', () => {
        expect(
            isUnchanged({ ...opened, repeatDays: opened.repeatDays | Weekdays.friday }, opened)
        ).toBe(false);
    });

    it('should notice the interval changing', () => {
        expect(isUnchanged({ ...opened, repeat: 'everyOtherWeek' }, opened)).toBe(false);
    });

    it('should notice the repeat being turned off', () => {
        expect(isUnchanged({ ...opened, repeat: 'never' }, opened)).toBe(false);
    });

    /*
     * Compared on what would go on the wire rather than on the form fields, so a day mask still
     * sitting in a draft that has since been switched to "just once" does not read as a change —
     * turning the repeat off sends `none` either way, and posting an event that says nothing new is
     * what this guard exists to prevent.
     */
    it('should see two forms that post the same rule as the same rule', () => {
        const off = aDraft({ repeat: 'never', repeatDays: Weekdays.none });
        const offWithStaleDays = aDraft({ repeat: 'never', repeatDays: Weekdays.monday });

        expect(isUnchanged(offWithStaleDays, off)).toBe(true);
    });
});

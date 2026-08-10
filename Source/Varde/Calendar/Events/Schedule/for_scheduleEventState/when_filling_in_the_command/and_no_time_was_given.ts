import { describe, expect, it } from 'vitest';

import { Weekdays } from '../../../../../Chores/Weekdays';
import { canSubmit, emptyDraft, foreverDate, toScheduleValues } from '../../scheduleEventState';

const aDraft = (overrides: Partial<ReturnType<typeof emptyDraft>> = {}) => ({
    ...emptyDraft('2026-08-11'),
    title: 'Svømming',
    ...overrides,
});

describe('when filling in the command and no time was given', () => {
    const values = toScheduleValues(aDraft({ startsAt: '', endsAt: '' }));

    /*
     * The unset `TimeOnly` is exactly 00:00, so sending midnight would be indistinguishable from an
     * entry that genuinely starts at midnight — the trap `CALENDAR.md` §1 states outright. Dropping
     * both fields is what lets the backend derive `isAllDay`.
     */
    it('should send no start time rather than midnight', () => {
        expect(values.startsAt).toBeUndefined();
    });

    it('should send no end time either', () => {
        expect(values.endsAt).toBeUndefined();
    });
});

describe('when filling in the command and only a start was given', () => {
    const values = toScheduleValues(aDraft({ startsAt: '14:30', endsAt: '' }));

    it('should send the start', () => {
        expect(values.startsAt).toBe('14:30');
    });

    it('should send no end, because an appointment may simply not have one', () => {
        expect(values.endsAt).toBeUndefined();
    });
});

describe('when filling in the command and an end was given without a start', () => {
    const values = toScheduleValues(aDraft({ startsAt: '', endsAt: '15:00' }));

    it('should drop the end too, because a thing that finishes without starting is not a thing', () => {
        expect(values.startsAt).toBeUndefined();
        expect(values.endsAt).toBeUndefined();
    });
});

describe('when filling in the command and it does not come back', () => {
    const values = toScheduleValues(aDraft({ repeat: 'never', repeatDays: Weekdays.tuesday }));

    it('should turn the repeat off with an empty day mask', () => {
        expect(values.repeatsOn).toBe(Weekdays.none);
    });

    it('should pair the empty mask with an interval of one, which is what off means', () => {
        expect(values.repeatsEvery).toBe(1);
    });

    it('should still send the forever sentinel rather than a blank end date', () => {
        expect(values.repeatsUntil).toBe(foreverDate);
    });
});

describe('when filling in the command and it comes back every other week', () => {
    const values = toScheduleValues(
        aDraft({
            repeat: 'everyOtherWeek',
            repeatDays: Weekdays.monday | Weekdays.wednesday,
            repeatUntil: '2026-06-19',
        })
    );

    it('should count two weeks between landings', () => {
        expect(values.repeatsEvery).toBe(2);
    });

    it('should carry the day mask through untouched', () => {
        expect(values.repeatsOn).toBe(Weekdays.monday | Weekdays.wednesday);
    });

    it('should carry the end date the household chose', () => {
        expect(values.repeatsUntil).toBe('2026-06-19');
    });
});

describe('when filling in the command and it comes back every week with no end', () => {
    const values = toScheduleValues(
        aDraft({ repeat: 'everyWeek', repeatDays: Weekdays.tuesday, repeatUntil: '' })
    );

    it('should count one week between landings', () => {
        expect(values.repeatsEvery).toBe(1);
    });

    it('should say forever rather than leaving the end blank', () => {
        expect(values.repeatsUntil).toBe(foreverDate);
    });
});

describe('when filling in the command and whose it is was chosen', () => {
    it('should mark a household entry as the household\'s', () => {
        expect(toScheduleValues(aDraft({ owner: 'household' })).forHousehold).toBe(true);
    });

    it('should mark a personal entry as not the household\'s', () => {
        expect(toScheduleValues(aDraft({ owner: 'mine' })).forHousehold).toBe(false);
    });
});

describe('when filling in the command and the words carry stray spaces', () => {
    const values = toScheduleValues(
        aDraft({ title: '  Svømming  ', location: ' Bassenget ', notes: '  ' })
    );

    it('should trim the title', () => {
        expect(values.title).toBe('Svømming');
    });

    it('should trim the place', () => {
        expect(values.location).toBe('Bassenget');
    });

    it('should leave a note of nothing but spaces as nothing', () => {
        expect(values.notes).toBe('');
    });
});

describe('when filling in the command and a kind was chosen', () => {
    it('should send the enum value the backend numbers it with', () => {
        expect(toScheduleValues(aDraft({ kind: 'activity' })).kind).toBe(3);
    });

    it('should send the unset kind when nothing was chosen', () => {
        expect(toScheduleValues(aDraft({ kind: 'none' })).kind).toBe(0);
    });
});

describe('when deciding whether the form can be sent', () => {
    /*
     * An affordance and not a rule. `ScheduleValidator` runs `title.notEmpty()` inside the browser
     * before the request leaves, and its message is hard-coded English in `@cratis/arc` — so the
     * only way a Norwegian household never meets it is for the control to be dead until there is a
     * title. Everything else is refused by the server, already translated.
     */
    it('should stay dead while there is no title', () => {
        expect(canSubmit(aDraft({ title: '' }))).toBe(false);
    });

    it('should stay dead for a title of nothing but spaces', () => {
        expect(canSubmit(aDraft({ title: '   ' }))).toBe(false);
    });

    it('should stay dead while there is no day', () => {
        expect(canSubmit(aDraft({ day: '' }))).toBe(false);
    });

    it('should come alive once there is a title and a day', () => {
        expect(canSubmit(aDraft())).toBe(true);
    });
});

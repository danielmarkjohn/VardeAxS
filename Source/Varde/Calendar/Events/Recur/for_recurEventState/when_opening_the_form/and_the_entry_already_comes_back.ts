import { describe, expect, it } from 'vitest';

import { Weekdays } from '../../../../../Chores/Weekdays';
import { repeatChoiceFor, repeatDraftFrom, type RepeatingLike } from '../../recurEventState';

const anEntry = (overrides: Partial<RepeatingLike> = {}): RepeatingLike => ({
    repeatsOn: Weekdays.tuesday | Weekdays.thursday,
    repeatsEvery: 1,
    repeatsUntil: '9999-12-31',
    ...overrides,
});

describe('when opening the form and the entry already comes back every week', () => {
    const draft = repeatDraftFrom(anEntry());

    /*
     * The form has to open holding the WHOLE rule, because `Recur` replaces rather than merges. A
     * form that opened empty and posted itself would read as "just set an end date" and would in
     * fact clear the days.
     */
    it('should open on every week', () => {
        expect(draft.repeat).toBe('everyWeek');
    });

    it('should carry the days it already lands on', () => {
        expect(draft.repeatDays).toBe(Weekdays.tuesday | Weekdays.thursday);
    });

    /*
     * A mask nobody declared — Tuesday|Thursday is 10 — and it stays a plain number the whole way.
     * This is the shape slice.md invariant 6 exists for: as a [Flags] enum it writes fine and throws
     * on the read, taking the projection with it.
     */
    it('should keep the mask as a number rather than a named combination', () => {
        expect(draft.repeatDays).toBe(10);
    });

    it('should show no end date for a repeat that runs forever', () => {
        expect(draft.repeatUntil).toBe('');
    });
});

describe('when opening the form and the repeat has an end date', () => {
    const draft = repeatDraftFrom(anEntry({ repeatsUntil: '2026-06-19' }));

    it('should carry the end the household set', () => {
        expect(draft.repeatUntil).toBe('2026-06-19');
    });
});

describe('when opening the form and the entry comes back every other week', () => {
    const draft = repeatDraftFrom(anEntry({ repeatsEvery: 2 }));

    it('should open on every other week', () => {
        expect(draft.repeat).toBe('everyOtherWeek');
    });

    it('should keep the interval it read', () => {
        expect(draft.everyWeeks).toBe(2);
    });
});

describe('when opening the form and the entry repeats on its own weekday only', () => {
    const choice = repeatChoiceFor(anEntry({ repeatsOn: Weekdays.none, repeatsEvery: 2 }));

    /*
     * An interval with no mask still repeats — on the entry's own weekday — which is why the day
     * list is appended to the phrase rather than required by it. "Annenhver torsdag" is a supported
     * pattern with an empty mask.
     */
    it('should still count as a repeat rather than as nothing', () => {
        expect(choice).toBe('everyOtherWeek');
    });
});

import { describe, expect, it } from 'vitest';

import { addDays } from '../../../kitchenDates';
import { plannerWeek } from '../../mealPlannerState';
import { aDish, aPlan, dayOf, dishId, monday, planId } from '../given/plans';

/*
 * The join the composed `KitchenWeek` does on the server, done here instead because the planner
 * reads the two OBSERVABLE queries so it re-draws itself when a plan lands.
 *
 * Three things come out, and each is a decision the server makes for the same reason:
 *   • a cleared plan — retired, not deleted, and still in `AllPlans`
 *   • a plan for another week
 *   • a plan whose dish is no longer in the registry, which would be a row with no name on it
 */
describe('when laying the plans over a week and some of them do not belong on it', () => {
    const dishes = [aDish(1, 'Fårikål'), aDish(2, 'Fiskegrateng'), aDish(3, 'Lapskaus')];

    const plans = [
        aPlan(1, 1, dayOf(1)),
        aPlan(2, 2, dayOf(1)),
        aPlan(3, 3, dayOf(4), { isCleared: true }),
        aPlan(4, 1, addDays(monday, 9)),
        { id: planId(5), dish: dishId(99), on: dayOf(2), isCleared: false },
    ];

    const days = plannerWeek(plans, dishes, monday, dayOf(2));

    it('should draw all seven days', () => {
        expect(days).toHaveLength(7);
    });

    it('should put both of Tuesday’s plans on Tuesday', () => {
        expect(days[1].planned.map(entry => entry.name)).toEqual(['Fiskegrateng', 'Fårikål']);
    });

    it('should take a cleared plan off the calendar without pretending it never existed', () => {
        expect(days[4].planned).toEqual([]);
    });

    it('should leave a plan for another week out of this one', () => {
        expect(days.flatMap(day => day.planned)).toHaveLength(2);
    });

    it('should drop a plan pointing at a dish the registry no longer has', () => {
        expect(days[2].planned).toEqual([]);
    });

    it('should carry the plan id, which is what move and clear act on', () => {
        expect(days[1].planned.map(entry => entry.planId).sort()).toEqual(
            [planId(1), planId(2)].sort()
        );
    });

    it('should mark the days that have been and gone', () => {
        expect(days.map(day => day.isPast)).toEqual([true, true, false, false, false, false, false]);
    });

    it('should draw seven empty days when nothing has been planned at all', () => {
        const empty = plannerWeek([], dishes, monday, dayOf(2));

        expect(empty).toHaveLength(7);
        expect(empty.every(day => day.planned.length === 0)).toBe(true);
    });

    it('should survive both queries coming back with nothing, which is what they do today', () => {
        const nothing = plannerWeek(undefined, undefined, monday, dayOf(2));

        expect(nothing).toHaveLength(7);
        expect(nothing.every(day => day.planned.length === 0)).toBe(true);
    });
});

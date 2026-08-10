import { describe, expect, it } from 'vitest';

import { buildPlan } from '../../routineCatalogState';
import { aRoutine } from '../given/catalog';

/*
 * The mask travels as a number because a `[Flags]` enum cannot round-trip through the serializer.
 * Tuesday | Thursday is 10, which nobody declared, and it is the combination that broke the read
 * path — so it is the one specced here rather than a named one that would pass either way.
 */
const tuesdayAndThursday = (1 << 1) | (1 << 3);

const aTuesday = new Date(2026, 7, 11);
const aWednesday = new Date(2026, 7, 12);
const aSunday = new Date(2026, 7, 16);

describe('when reading one plan and it runs on two days nobody named', () => {
    const routine = aRoutine({ days: tuesdayAndThursday });

    it('should say it is in the day on one of the two', () => {
        expect(buildPlan(routine, aTuesday).runsToday).toBe(true);
    });

    it('should say it is not in the day between them', () => {
        expect(buildPlan(routine, aWednesday).runsToday).toBe(false);
    });

    it('should carry the mask through as the number it arrived as', () => {
        expect(buildPlan(routine, aTuesday).days).toBe(10);
    });

    it('should read Sunday off the last bit rather than the first', () => {
        const weekendPlan = aRoutine({ days: (1 << 5) | (1 << 6) });
        expect(buildPlan(weekendPlan, aSunday).runsToday).toBe(true);
        expect(buildPlan(weekendPlan, aTuesday).runsToday).toBe(false);
    });

    it('should say a routine with no day picked is in no day', () => {
        expect(buildPlan(aRoutine({ days: 0 }), aTuesday).runsToday).toBe(false);
    });
});

import { describe, expect, it } from 'vitest';

import { buildCatalog } from '../../routineCatalogState';
import { aMember, aRoutine, aTuesday, memberId, routineId } from '../given/catalog';

describe('when grouping the household plans and one was taken out of the day', () => {
    const emily = aMember(1, 'Emily');
    const live = aRoutine({ id: routineId(1), title: 'Morgenen', anchor: 1 });
    const retired = aRoutine({ id: routineId(2), title: 'Bading', anchor: 1, isRetired: true });

    it('should leave a retired routine out of the list by default', () => {
        const groups = buildCatalog([live, retired], [emily], {
            today: aTuesday,
            includeRetired: false,
        });
        expect(groups[0].routines.map(routine => routine.id)).toEqual([routineId(1)]);
    });

    it('should bring it back when the filter asks for it', () => {
        const groups = buildCatalog([live, retired], [emily], {
            today: aTuesday,
            includeRetired: true,
        });
        expect(groups[0].routines.map(routine => routine.id)).toEqual([
            routineId(1),
            routineId(2),
        ]);
    });

    it('should sink it below the live ones rather than sorting it in among them', () => {
        const laterLive = aRoutine({ id: routineId(3), title: 'Kvelden', anchor: 6 });
        const groups = buildCatalog([retired, laterLive, live], [emily], {
            today: aTuesday,
            includeRetired: true,
        });
        expect(groups[0].routines.map(routine => routine.isRetired)).toEqual([
            false,
            false,
            true,
        ]);
    });

    it('should never say a retired routine is in today’s day', () => {
        const groups = buildCatalog([retired], [emily], {
            today: aTuesday,
            includeRetired: true,
        });
        expect(groups[0].routines[0].runsToday).toBe(false);
    });

    it('should collect a routine belonging to nobody still here rather than dropping it', () => {
        const orphan = aRoutine({ id: routineId(9), belongsTo: memberId(7) });
        const groups = buildCatalog([orphan], [emily], {
            today: aTuesday,
            includeRetired: false,
        });
        expect(groups[groups.length - 1].name).toBeUndefined();
        expect(groups[groups.length - 1].routines.map(routine => routine.id)).toEqual([
            routineId(9),
        ]);
    });
});

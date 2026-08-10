import { describe, expect, it } from 'vitest';

import { buildCatalog, isCatalogBare } from '../../routineCatalogState';
import { aMember, aRoutine, aTuesday, memberId, routineId } from '../given/catalog';

describe('when grouping the household plans and two members each have routines', () => {
    const emily = aMember(1, 'Emily');
    const oliver = aMember(2, 'Oliver');

    const emilysEvening = aRoutine({
        id: routineId(1),
        title: 'Kvelden',
        anchor: 6,
        belongsTo: memberId(1),
    });
    const emilysMorning = aRoutine({
        id: routineId(2),
        title: 'Morgenen',
        anchor: 1,
        belongsTo: memberId(1),
    });
    const oliversMorning = aRoutine({
        id: routineId(3),
        title: 'Morgenen',
        anchor: 1,
        belongsTo: memberId(2),
    });

    const groups = buildCatalog([emilysEvening, emilysMorning, oliversMorning], [emily, oliver], {
        today: aTuesday,
        includeRetired: false,
    });

    it('should give each member their own group, in the order the household query returned them', () => {
        expect(groups.map(group => group.name)).toEqual(['Emily', 'Oliver']);
    });

    it('should put a member’s routines in the order the day happens', () => {
        expect(groups[0].routines.map(routine => routine.id)).toEqual([
            routineId(2),
            routineId(1),
        ]);
    });

    it('should keep one member’s routines out of another’s group', () => {
        expect(groups[1].routines.map(routine => routine.id)).toEqual([routineId(3)]);
    });

    it('should not call a catalogue with routines in it bare', () => {
        expect(isCatalogBare(groups)).toBe(false);
    });

    it('should still give a member with no routines a group of their own', () => {
        const alone = buildCatalog([], [emily], { today: aTuesday, includeRetired: false });
        expect(alone).toHaveLength(1);
        expect(alone[0].routines).toHaveLength(0);
    });

    it('should call a catalogue holding nothing bare', () => {
        expect(
            isCatalogBare(buildCatalog([], [emily, oliver], {
                today: aTuesday,
                includeRetired: false,
            }))
        ).toBe(true);
    });
});

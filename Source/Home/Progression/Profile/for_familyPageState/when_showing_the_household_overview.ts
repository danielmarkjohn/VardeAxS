import { describe, expect, it } from 'vitest';

import { householdOrder, waitingTotal } from '../familyPageState';

const member = (name: string, experience: number, owed = 0) => ({ name, experience, owed });

/*
 * These are guard specs, not coverage. They exist so that adding a sort to the household overview
 * fails a test whose name says why it must not be added — D-3: nothing in this app ranks one member
 * against another, and the harm being avoided is automated parental differential treatment.
 */
describe('when showing the household overview', () => {
    it('should keep the order the server gave, even when experience descends', () => {
        const profiles = [
            member('Mum', 4200),
            member('Dad', 3100),
            member('Emily', 640),
            member('Oskar', 120),
        ];

        expect(householdOrder(profiles).map(row => row.name)).toEqual([
            'Mum',
            'Dad',
            'Emily',
            'Oskar',
        ]);
    });

    it('should keep the order the server gave, even when experience ascends', () => {
        // The same assertion from the other direction: a sort that happens to agree with the input
        // in one fixture would pass the test above and fail this one.
        const profiles = [member('Oskar', 120), member('Emily', 640), member('Mum', 4200)];

        expect(householdOrder(profiles).map(row => row.name)).toEqual(['Oskar', 'Emily', 'Mum']);
    });

    it('should not put the member with the most experience first', () => {
        const profiles = [member('Oskar', 1), member('Emily', 9_999)];
        expect(householdOrder(profiles)[0].name).toEqual('Oskar');
    });

    it('should hand back a copy so nobody can sort the query data in place', () => {
        const profiles = [member('Emily', 640), member('Oskar', 120)];
        const ordered = householdOrder(profiles);

        expect(ordered).not.toBe(profiles);
        expect(ordered).toEqual(profiles);
    });

    it('should cope with an empty household', () => {
        expect(householdOrder([])).toEqual([]);
    });
});

describe('when totalling what the household is waiting for', () => {
    it('should add up what everybody is owed', () => {
        // One number for everybody, never a figure per member set beside another.
        expect(waitingTotal([member('Emily', 0, 18), member('Oskar', 0, 4)])).toEqual(22);
    });

    it('should total nothing when nothing is owed', () => {
        expect(waitingTotal([member('Emily', 0, 0)])).toEqual(0);
    });

    it('should treat a missing balance as nothing owed', () => {
        // The query's default value is an empty object, so the first render sees undefined fields.
        expect(waitingTotal([{ name: 'Emily', owed: undefined as unknown as number }])).toEqual(0);
    });

    it('should total an empty household as nothing', () => {
        expect(waitingTotal([])).toEqual(0);
    });
});

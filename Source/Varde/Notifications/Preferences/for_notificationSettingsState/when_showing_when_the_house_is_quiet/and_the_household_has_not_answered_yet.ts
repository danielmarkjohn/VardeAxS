import { describe, expect, it } from 'vitest';

import { MemberRole } from '../../../../Household/MemberRole';
import {
    hasUnsavedQuietHours,
    mayChooseQuietHours,
    quietWindowOf,
} from '../../notificationSettingsState';

describe('when showing when the house is quiet and the household has not answered yet', () => {
    it('should show no window rather than guessing at the one in force', () => {
        expect(quietWindowOf(undefined)).toBeUndefined();
        expect(quietWindowOf({})).toBeUndefined();
        expect(quietWindowOf({ from: 21 })).toBeUndefined();
    });

    it('should refuse anything that is not an hour of the day', () => {
        expect(quietWindowOf({ from: 24, until: 7 })).toBeUndefined();
        expect(quietWindowOf({ from: -1, until: 7 })).toBeUndefined();
        expect(quietWindowOf({ from: 21.5, until: 7 })).toBeUndefined();
    });

    it('should treat anything the pickers hold as unsaved while nothing is known', () => {
        expect(hasUnsavedQuietHours({ from: 0, until: 0 }, undefined)).toBe(true);
    });

    it('should offer the choice to a parent and to the administrator', () => {
        expect(mayChooseQuietHours(MemberRole.parent)).toBe(true);
        expect(mayChooseQuietHours(MemberRole.administrator)).toBe(true);
    });

    it('should not hand a child the lever that decides when the house hears things', () => {
        expect(mayChooseQuietHours(MemberRole.child)).toBe(false);
        expect(mayChooseQuietHours(MemberRole.none)).toBe(false);
        expect(mayChooseQuietHours(undefined)).toBe(false);
    });
});

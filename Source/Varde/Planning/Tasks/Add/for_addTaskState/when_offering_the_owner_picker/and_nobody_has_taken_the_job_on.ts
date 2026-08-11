import { describe, expect, it } from 'vitest';

import { emptyOwner, hasOwner, ownerNameFor, ownerOptions, type MemberLike } from '../../addTaskState';

describe('when offering the owner picker and nobody has taken the job on', () => {
    const members: readonly MemberLike[] = [
        { memberId: 'member-1', name: 'Sindre' },
        { memberId: 'member-2', name: 'Emily' },
    ];

    const options = ownerOptions(members, 'Ingen ennå');

    it('should offer nobody first, as a destination rather than a gap', () => {
        expect(options[0]).toEqual({ value: '', label: 'Ingen ennå' });
    });

    it('should offer everybody in the household after it', () => {
        expect(options.slice(1)).toEqual([
            { value: 'member-2', label: 'Emily' },
            { value: 'member-1', label: 'Sindre' },
        ]);
    });

    it('should fall back to name when no member carries a role', () => {
        expect(options.map(option => option.label)).toEqual(['Ingen ennå', 'Emily', 'Sindre']);
    });

    it('should still offer nobody when the member list has not arrived', () => {
        expect(ownerOptions(undefined, 'Ingen ennå')).toEqual([
            { value: '', label: 'Ingen ennå' },
        ]);
    });

    it('should name the member a task belongs to', () => {
        expect(ownerNameFor(members, 'member-2', 'Ingen ennå')).toBe('Emily');
    });

    it('should say nobody for the unset sentinel rather than printing a guid', () => {
        expect(ownerNameFor(members, emptyOwner, 'Ingen ennå')).toBe('Ingen ennå');
        expect(ownerNameFor(members, undefined, 'Ingen ennå')).toBe('Ingen ennå');
    });

    it('should say nobody for a member the household no longer has', () => {
        expect(ownerNameFor(members, 'member-9', 'Ingen ennå')).toBe('Ingen ennå');
    });

    it('should read the unset sentinel as unowned', () => {
        expect(hasOwner(emptyOwner)).toBe(false);
        expect(hasOwner('')).toBe(false);
        expect(hasOwner('member-1')).toBe(true);
    });
});

import { describe, expect, it } from 'vitest';

import { ownerOptions, type MemberLike } from '../../addTaskState';

/*
 * The ordering this pins was lost once, silently, and no gate saw it.
 *
 * These sheets were fed by `Progression/Profile.Everyone`, which sorts by role then name as a
 * recorded decision. When they moved to `Household/Members/Listing.AllMembers` — to stop shipping
 * every member's earnings into a child's browser — the ordering left with the old query. Measured
 * live afterwards: the child had moved from first to last, in the picker whose commonest use is
 * handing a task to her.
 *
 * So this spec is not about a sort. It is about an ordering being a property of the picker rather
 * than of whichever query happens to feed it.
 */
describe('when offering the owner picker and the household has a child, a parent and an administrator', () => {
    const child = 1;
    const parent = 2;
    const administrator = 3;

    const members: readonly MemberLike[] = [
        { memberId: 'member-mamma', name: 'Mamma', role: administrator },
        { memberId: 'member-pappa', name: 'Pappa', role: parent },
        { memberId: 'member-emily', name: 'Emily', role: child },
    ];

    const labels = ownerOptions(members, 'Ingen ennå').map(option => option.label);

    it('should offer the child first, because handing her a task is what the picker is for', () => {
        expect(labels).toEqual(['Ingen ennå', 'Emily', 'Pappa', 'Mamma']);
    });

    it('should not depend on the order the server happened to send', () => {
        const reversed = [...members].reverse();

        expect(ownerOptions(reversed, 'Ingen ennå').map(option => option.label)).toEqual(labels);
    });

    it('should separate two members of the same role by name', () => {
        const twoChildren: readonly MemberLike[] = [
            { memberId: 'member-storm', name: 'Storm', role: child },
            { memberId: 'member-emily', name: 'Emily', role: child },
            { memberId: 'member-pappa', name: 'Pappa', role: parent },
        ];

        expect(ownerOptions(twoChildren, 'Ingen ennå').map(option => option.label)).toEqual([
            'Ingen ennå',
            'Emily',
            'Storm',
            'Pappa',
        ]);
    });

    it('should put a member carrying no role last rather than dropping or throwing on them', () => {
        const withStranger: readonly MemberLike[] = [
            { memberId: 'member-stranger', name: 'Aaaa' },
            { memberId: 'member-pappa', name: 'Pappa', role: parent },
        ];

        expect(ownerOptions(withStranger, 'Ingen ennå').map(option => option.label)).toEqual([
            'Ingen ennå',
            'Pappa',
            'Aaaa',
        ]);
    });
});

import { isUnsetGuid, unsetGuid } from '../../guids';

import { MemberRole } from '../MemberRole';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the household administration screen.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Also where the chore and reward catalogues reach for the "unset member" sentinel, so that the
 * word `unassigned` — which is a *member* reading of the empty `Guid`, not a universal one — stays
 * named here. The value itself is `guids.ts`; what it means about a member is this file's.
 */

/**
 * The sentinel `MemberId.NotSet` serializes as — an empty `Guid`, meaning "nobody in particular".
 *
 * An alias for {@link unsetGuid} rather than a second copy of the literal. The name is worth
 * keeping: a `HomeSelectField` offering "Anyone" wants a value that reads as a member id at the
 * call site, not as a general-purpose zero.
 */
export const unsetMemberId = unsetGuid;

/**
 * Whether an id means "nobody in particular".
 *
 * On a chore or a reward that is an *absence*: nobody has been given it, so anybody may take it.
 * Do not copy this reading elsewhere — the same empty `Guid` on a calendar entry is a statement
 * rather than an absence, and means the entry is the household's.
 *
 * @param value The id to test, as a string.
 * @returns True for the unset sentinel, and for nothing at all.
 */
export const isUnassigned = (value: string | null | undefined): boolean =>
    isUnsetGuid(value);

/** A member with a place on the household's active surfaces. */
export interface MemberPresenceLike {
    /** Whether the member is currently here. Missing on an older document means present. */
    readonly isHere?: boolean;
}

/** A household member, as the administration table reads one. */
export interface MemberRowLike extends MemberPresenceLike {
    /** What the member is shown as. */
    readonly name: string;
    /** What the member is allowed to do. */
    readonly role: MemberRole;
}

/**
 * Keeps only the members who currently belong on an active household surface.
 *
 * Filtering preserves the source order. A child navigates the member picker by memory, so somebody
 * stepping back may remove one tile but must never reshuffle the people who remain.
 *
 * @param members Everyone the complete household listing returned.
 * @returns Present members, in the same relative order.
 */
export const activeMembers = <TMember extends MemberPresenceLike>(
    members: readonly TMember[],
): TMember[] => members.filter((member) => member.isHere !== false);

/**
 * The member list in the order it is drawn: administrator, parents, children, alphabetical within
 * each.
 *
 * The same order `MemberProfile.Everyone` uses on the server, so the two screens a parent flips
 * between never disagree about where somebody sits. Role descending rather than ascending puts the
 * administrator — the person who has to be found first when something needs changing — at the top.
 *
 * This is an administration table, so ordering it is bookkeeping. Nothing here is ordered by
 * anything a member did.
 *
 * @param members Every member of the household.
 * @returns The rows to draw.
 */
export const orderedMembers = <TMember extends MemberRowLike>(
    members: readonly TMember[],
): TMember[] =>
    [...members].sort((left, right) => {
        if (left.role !== right.role) return right.role - left.role;
        return left.name.localeCompare(right.name);
    });

/** Path into `strings.parent.roles` for a role. */
export type RoleLabelKey = 'none' | 'child' | 'parent' | 'administrator';

/**
 * The strings key for a role.
 *
 * An unrecognised value maps to `none` rather than throwing: a role added on the server before the
 * frontend learns about it should print "Not set", not blank out the administration table.
 *
 * @param role The member's role.
 * @returns The key to read out of `strings.parent.roles`.
 */
export const roleLabelKey = (role: MemberRole): RoleLabelKey => {
    switch (role) {
        case MemberRole.child:
            return 'child';
        case MemberRole.parent:
            return 'parent';
        case MemberRole.administrator:
            return 'administrator';
        default:
            return 'none';
    }
};

/** A member, as the avatar picker needs to know about one. */
export interface MemberAvatarLike {
    /** The avatar key the member signs in by. */
    readonly avatar: string;
}

/**
 * The avatar keys already spoken for.
 *
 * Handed to the picker so taken pictures are drawn greyed with a padlock rather than removed: a
 * child looking for the fox has to see that the fox exists and belongs to her brother, or the grid
 * silently changes shape between visits and she cannot navigate it from memory.
 *
 * @param members Every member of the household.
 * @returns The keys in use, without duplicates or blanks.
 */
export const takenAvatars = (members: readonly MemberAvatarLike[]): string[] => [
    ...new Set(members.map((member) => member.avatar).filter(Boolean)),
];

/**
 * How many administrators the household has.
 *
 * At least one present administrator is required, and the backend enforces the everyday refusal.
 * Counting here is only so the screen can say where the household currently stands.
 *
 * @param members Every member of the household.
 * @returns The number of administrators.
 */
export const administratorCount = (members: readonly MemberRowLike[]): number =>
    members.filter(
        (member) => member.isHere !== false && member.role === MemberRole.administrator,
    ).length;

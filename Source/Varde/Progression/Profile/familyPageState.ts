/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the household overview.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ THIS SCREEN IS NOT A LEADERBOARD, AND MUST NOT BECOME ONE.
 *
 * `MemberProfile.Everyone` orders by role and then by name — deliberately, and it says so in its own
 * remarks. Nothing in this module or in the view it feeds may reorder that, add a sort control, or
 * derive a rank, a position, a "best" or a "most". The product decision behind it (D-3) is that
 * nothing in the app ranks one member against another: the specific harm is automated parental
 * differential treatment, and a screen showing four children side by side sorted by XP is the most
 * direct route to it the codebase has.
 *
 * The functions below are the whole of what this screen is allowed to compute. The one that looks
 * pointless — `householdOrder` — is the point: it exists so the guarantee has a name and a spec, and
 * so that anyone adding a `.sort()` has to delete a test that says why not.
 */

/** A member's standing, as the household overview reads one. */
export interface FamilyMemberLike {
    /** What the member is shown as. */
    readonly name: string;
    /** What a parent still owes them, in whole kroner. */
    readonly owed: number;
}

/**
 * The household in the order the server gave it: role, then name.
 *
 * A copy rather than the input array, so a caller cannot sort the query's data in place and change
 * what every other screen sees — but the ORDER is never touched. There is no second argument, no
 * comparator and no options object, and none may be added.
 *
 * @param profiles Every member's standing, as `Everyone` returned it.
 * @returns The same members, in the same order.
 */
export const householdOrder = <TProfile>(profiles: readonly TProfile[]): TProfile[] => [...profiles];

/**
 * What the household owes in total.
 *
 * A single number for everybody, not a figure per member set beside another — the same total the
 * payout queue shows, so a parent glancing at the family screen knows whether the queue is worth
 * opening. Legitimate precisely because it compares nobody.
 *
 * @param profiles Every member's standing.
 * @returns The total still to be handed over, in whole kroner.
 */
export const waitingTotal = (profiles: readonly FamilyMemberLike[]): number =>
    profiles.reduce((total, profile) => total + (profile.owed ?? 0), 0);

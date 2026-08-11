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

/** A member's own answers about the game, as her card has to draw them. */
export interface GameFiguresLike {
    /** Whether she is in the levelling game. */
    readonly showsLevels: boolean;
    /** Whether she has taken the streak on. */
    readonly showsStreak: boolean;
}

/** What of the game a card may draw for one member. */
export interface GameFigures {
    /** Draw the level badge, the bar and the experience figure. */
    readonly showsLevels: boolean;
    /** Draw the streak flame. */
    readonly showsStreak: boolean;
    /** Whether there is any game band at all. False means the card simply has no middle. */
    readonly any: boolean;
}

/**
 * What a member's card may draw about the game, from her own answers and never from her numbers.
 *
 * ⚠ **A member who has left the game shows her name and her face, and nothing stands in for what is
 * gone.** Not a dash, not an empty cell, not the words "turned off" — this card is on a wall tablet
 * in a kitchen the whole household walks through, and a label announcing that somebody opted out
 * broadcasts a private choice to everyone in the house. Declining is supposed to cost nothing; a
 * caption naming the decline is a cost. **The absence has to be structural rather than announced**,
 * which is the same rule household periods are held to.
 *
 * `any` is what keeps that from turning into its own tell. A band that renders empty is a reserved
 * space with nothing in it, which is the drawn emptiness this whole screen refuses one level up —
 * so a card with no game on it does not draw the band at all, and the card's two remaining facts
 * bottom-align with every sibling's. See `FamilyView.tsx` for how the alignment is held.
 *
 * Read off her flags, never off the figures beside them: the server zeroes what she switched off, so
 * a badge drawn from the number alone puts "Level 1" and an empty bar on her card next to a sibling
 * at level 5 — a choice rendered as a deficit, on the one screen whose whole design is that it must
 * never rank anybody.
 *
 * @param profile The member's standing, carrying her own two answers.
 * @returns Which figures her card may draw.
 */
export const gameFiguresFor = (profile: GameFiguresLike): GameFigures => ({
    showsLevels: profile.showsLevels,
    showsStreak: profile.showsStreak,
    any: profile.showsLevels || profile.showsStreak,
});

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

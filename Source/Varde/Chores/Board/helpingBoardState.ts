/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * What a parent helping with somebody else's board is given to draw.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * `Chores/Decline` and `Chores/Complete` both admit two callers — `session.Is(memberId) ||
 * session.IsParent` — and until this module existed only the first of them had a screen. The
 * validator's own remarks call the second one the point of the feature: *"A parent clearing a
 * child's board on a hard day is the app doing its job: it removes the demand without the child
 * having to pick up a tablet to do it."* That is the path this file draws.
 *
 * ⚠ **This is a helping surface and it must never become a monitoring one**, and the guarantee is
 * the *controls*, not the copy. Every card drawn here offers exactly two answers, and both of them
 * take the card off her board:
 *
 *   • «Ikke i dag» — the demand is removed.
 *   • «Gjort» — the work is recorded and the demand is removed.
 *
 * So the only thing a helper can do on this screen is make the list shorter. There is nothing here
 * that adds work to somebody else's day, and nothing that can be read as a report on how the day is
 * going — because a screen whose every control subtracts cannot be a report however often it is
 * opened. Do not add a third control, and do not add a line "for convenience".
 *
 * ── What is deliberately absent, and why each one is a decision rather than an omission ───────────
 *
 *   • **No count, no total, no rate, no streak, no "3 of 6", no trend.** {@link HelpingBoard} has
 *     one member and it is a list. A number on this screen is a number about a person, computed by
 *     an adult's device out of a child's day, and it is one `GROUP BY` in prose away from the
 *     compliance surface `Chores/Decline` was shaped to make unrepresentable.
 *   • **No history.** Only today. `BoardEntry.ForMember` computes the day fresh from a weekday mask
 *     and there is nowhere for yesterday to be, which is the property to preserve rather than route
 *     around.
 *   • **No finished work.** A done card can only be read, never reduced, so drawing one would put
 *     the single thing on this screen that is purely informational — and "which of hers are ticked"
 *     is exactly the view `Planning/NEXT-WAVE.md` refuses. {@link isStanding} is where that is
 *     decided, once.
 *   • **No locked teasers.** A teaser is a preview of what levelling up makes possible. There is
 *     nothing there to help with, so offering help would invent a demand in order to remove it.
 *
 * `boardState.ts` is the same board seen by the person whose board it is, and the two are
 * deliberately different files rather than one with a flag: the child's board is built around a
 * celebration and a header of her own standing, and every line of that is the wrong shape here.
 * What they *do* share is the two rules about what a card says — {@link rewardOf} and
 * {@link firstMoveOf} are imported rather than restated, because two copies of "what does this
 * chore pay" is how the two answers come to disagree.
 */

import type { Member } from '../../Household/Members/Listing/Listing';
import type { BoardEntry } from './Board';
import { firstMoveOf, rewardOf } from './boardState';

/**
 * The person being helped, as this screen is allowed to know her.
 *
 * ⚠ **Three fields, and the shortness is the point.** D18 allows her name and her avatar and
 * nothing else, so this screen reads `Household/Members/Listing`, which carries exactly that —
 * rather than `Progression/Profile`, which would put her level, her streak and what she is owed into
 * the hands of a screen whose whole design is that it holds no figures about her. A screen cannot
 * render a number it never fetched, and that is a stronger guarantee than remembering not to.
 *
 * Declared structurally rather than importing the proxy's class, so this module keeps knowing
 * nothing about how the member arrived.
 */
export interface HelpingMember {
    /** Her id, as the route spells it. */
    readonly id: string;
    /** What she is shown as. */
    readonly name: string;
    /** The picture she signs in by. */
    readonly avatar: string;
}

/**
 * One chore on her board that a helper can still do something about.
 *
 * ⚠ **Every field here is either the server's own row or something already drawn on the card a
 * child sees.** `reward` is the one number, and it is the number `ChoreCard` puts on the face of
 * every card on her own board — so it is not something this screen computed about her. Nothing may
 * be added that is derived from the *set* of cards rather than from one chore; see
 * {@link buildHelpingBoard}.
 */
export interface HelpingCard {
    /** The chore id as a string — the React key, and the handle every signal is keyed on. */
    readonly id: string;
    /** The entry exactly as the server sent it. */
    readonly entry: BoardEntry;
    /**
     * What this chore pays her, or `undefined` for a Plikt.
     *
     * `undefined` and `0` are different statements, exactly as they are on her own board: a Plikt
     * shows no money at all, where `0 kr` would say "this one pays nothing".
     */
    readonly reward: number | undefined;
    /** The one physical action that starts it, or `undefined` when nobody wrote one. */
    readonly firstMove: string | undefined;
    /** One of this card's two commands is in flight. */
    readonly busy: boolean;
}

/**
 * The whole of what the helping screen draws.
 *
 * ⚠ **One property, and it is a list.** This is the shape D18's mechanical test is taken against:
 * count the numbers on the screen, and the answer must be zero excluding what a card already shows
 * a child. A second property here — `count`, `doneToday`, `left`, anything — would be that number,
 * and it would arrive looking helpful. `for_helpingBoardState/when_deciding_what_the_helper_is_told`
 * fails if one appears.
 */
export interface HelpingBoard {
    /** The work still standing on her board today, in the order the server sent it. */
    readonly standing: readonly HelpingCard[];
}

/** What the helping screen knows that the server does not yet. */
export interface HelpingSignals {
    /**
     * Chores this helper has already answered for, gone from the list from the moment of the tap.
     *
     * Optimistic for the same reason the child's own decline is: the projection behind
     * `MemberSetAside` is eventually consistent, so the refresh that follows the command frequently
     * still carries the card. A helper who has just taken a chore off a child's board and still sees
     * it there cannot tell whether it worked, and the honest recovery — putting the card back when
     * the server refuses — is below.
     *
     * ⚠ It holds ids for one visit and is never rendered, counted or persisted. It is the one place
     * on this screen where a `.length` would compile; nothing may read it.
     */
    readonly answered?: readonly string[];
    /** The chore whose command is in flight. */
    readonly busy?: string;
}

/**
 * Whether a chore is work a helper can still take off her day.
 *
 * The two exclusions are the whole of what makes this screen a helping surface rather than a report:
 *
 *   • **Finished work.** Nothing to remove, so neither control means anything on it — and a band of
 *     ticked cards, drawn for an adult, about a child, is the parent-facing view of how she is doing
 *     that this product refuses by name.
 *   • **Locked work.** A preview of what levelling up makes possible, not a claim about today.
 *
 * Read off `levelsUntilUnlocked` rather than comparing levels here, for the reason `isLocked` gives:
 * the server already did the comparison.
 *
 * @param entry Today's entry, straight off `BoardEntry.ForMember`.
 * @returns True when the chore is still standing on her board today.
 */
export const isStanding = (entry: BoardEntry): boolean =>
    !entry.isDone && entry.levelsUntilUnlocked === 0;

/**
 * Turns her board into the cards a helper is offered.
 *
 * The order is the server's and is never re-sorted — the same refusal `Profile.Everyone` makes for
 * the family screen, one level down: a helping screen that put the "worst" chore first would be
 * ranking a child's day for an adult to read.
 *
 * ⚠ **The returned object is the assertion.** It carries the cards and nothing else, so no caller
 * can put a figure about her on the screen without adding a property here first — which is a
 * deliberate, visible act rather than a one-line addition. That is the same technique `MemberSetAside`
 * uses to keep a count of declines unrepresentable.
 *
 * @param entries Today's board, straight off `BoardEntry.ForMember`.
 * @param signals What has happened on this screen since the query last ran.
 * @returns The cards still standing, in the server's order.
 */
export const buildHelpingBoard = (
    entries: readonly BoardEntry[],
    signals: HelpingSignals = {},
): HelpingBoard => {
    const answered = signals.answered ?? [];

    const standing: HelpingCard[] = [];

    for (const entry of entries) {
        if (!isStanding(entry)) continue;

        const id = entry.choreId.toString();
        if (answered.includes(id)) continue;

        standing.push({
            id,
            entry,
            reward: rewardOf(entry),
            firstMove: firstMoveOf(entry),
            busy: signals.busy === id,
        });
    }

    return { standing };
};

/**
 * Finds the present member a helping route names, among everybody in the household.
 *
 * Case-insensitive, because the id arrives out of a URL that a person may have typed, pasted from a
 * log, or had normalised by something in between — and a `Guid` rendered in capitals is the same
 * member. Getting this wrong draws "no such member" at somebody who is standing right there in the
 * household list.
 *
 * @param members Everybody in the household, straight off `AllMembers`.
 * @param memberId The id in the route.
 * @returns Her name and picture, or `undefined` when nobody in the house has that id.
 */
export const memberBeingHelped = (
    members: readonly Member[],
    memberId: string,
): HelpingMember | undefined => {
    const wanted = memberId.trim().toLowerCase();
    if (wanted.length === 0) return undefined;

    const found = members.find((member) => member.id.toString().toLowerCase() === wanted);

    return found === undefined || !found.isHere
        ? undefined
        : { id: found.id.toString(), name: found.name, avatar: found.avatar };
};

/** What the helping screen draws, when it cannot draw the board yet. */
export type HelpingGate =
    /** She is known. Draw her board. */
    | 'board'
    /** The household list is still on its way. */
    | 'waiting'
    /** The household answered and nobody in it has that id. */
    | 'noSuchMember';

/** What the page knows at the moment it decides. */
export interface HelpingGateSignals {
    /** The household list has come back at least once. */
    readonly householdHasAnswered: boolean;
    /** Somebody in that list has the id the route names. */
    readonly memberIsInTheHousehold: boolean;
}

/**
 * Whether to draw her board, keep waiting, or say there is nobody by that id.
 *
 * ⚠ **The order of the two conditions is the rule.** A household list that has not answered yet
 * contains nobody, so deciding on membership first would tell a parent that Emily does not live here
 * — every time the screen is opened, for as long as the query takes. "Not found yet" and "not found"
 * are the same empty list and only `householdHasAnswered` tells them apart; it is the same guard
 * `mayClaimNothingToday` puts in front of the child's empty board, for the same reason.
 *
 * @param signals What the page knows.
 * @returns Which of the three screens to draw.
 */
export const helpingGate = (signals: HelpingGateSignals): HelpingGate => {
    if (signals.memberIsInTheHousehold) return 'board';

    return signals.householdHasAnswered ? 'noSuchMember' : 'waiting';
};

/** What the screen knows about its own emptiness, beyond the cards themselves. */
export interface EmptyHelpingBoardClaim {
    /** The board query has come back at least once for this member. */
    readonly boardHasAnswered: boolean;
    /** The house has stopped answering. */
    readonly unreachable: boolean;
}

/**
 * Whether the screen may say there is nothing standing on her board.
 *
 * ⚠ **An unanswered query and a cleared board are the same array.** `BoardEntry.ForMember`'s
 * generated default is `[]`, so a query that has not answered — or that failed at the transport and
 * therefore never will — hands this screen exactly what a board with nothing left on it hands it.
 * Left alone, a parent is told there is nothing to help with, which is a confident false statement
 * about somebody else's day and the one a helper has no way to doubt. Same rule as
 * `mayClaimNothingToday`, and it is on this screen for a sharper reason: the person reading it came
 * here to act, and the sentence tells her not to.
 *
 * ⚠ It says nothing about *why* the board is empty, and must not learn to. A day nothing was
 * scheduled for and a day everything was set aside are indistinguishable here on purpose — telling
 * them apart needs a sentence about what she declined, which is a count of refusals with the number
 * spelled out in words.
 *
 * @param board The cards, after building.
 * @param claim What the screen knows about where that emptiness came from.
 * @returns Whether to draw the "nothing standing" state.
 */
export const mayClaimNothingStanding = (
    board: HelpingBoard,
    claim: EmptyHelpingBoardClaim,
): boolean => board.standing.length === 0 && claim.boardHasAnswered && !claim.unreachable;

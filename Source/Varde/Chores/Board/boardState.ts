/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning a board query result into the three groups the board draws.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure, so the rules that matter most on the child's screen can be specified without a server, a
 * DOM or a clock. `BoardPage` owns the query and the timers; `BoardView` owns the markup; every
 * decision about *what a card is* lives here.
 *
 * The one subtlety worth knowing before reading further is the split between `celebrating` and
 * `settled`, and it comes straight out of UX.md → Motion:
 *
 *   • On tap, a chore joins `celebrating`. It renders as DONE — green disc, tick, struck-through
 *     title — but STAYS WHERE IT IS. The reward is felt immediately.
 *   • 480 ms later, once every interactive beat has finished, it joins `settled` and only then
 *     moves down under "Done today".
 *
 * Re-ordering on tap would move a tap target out from under a finger that is already travelling to
 * the next card, which is the one animation the design brief forbids outright.
 *
 * The second subtlety is «Ikke i dag», and it runs the other way:
 *
 *   • A card that is still to do offers TWO answers — the card itself is «done», and a small
 *     control beside it is «not today». A card offering only one answer is a demand; a card
 *     offering two is an offer, and that difference is the whole feature.
 *   • On tap, the chore leaves the board at once and does not come back today. It does not grey,
 *     it does not move under the done divider, and there is no "set aside" band — a visible pile
 *     of refusals is a scoreboard for refusals, which is the thing this must not become.
 *
 * Nothing here counts declines, and nothing may be added that could. `BoardGroups` has exactly
 * three bands on purpose; a fourth one holding what was set aside is one `.length` away from
 * "3 set aside today", which is a compliance metric with a friendly name. See
 * `Planning/Decisions/DECIDED-D10-a-decline-is-free.md`.
 *
 * The third subtlety is what the household has written down about a chore, and it splits in two:
 *
 *   • The FIRST MOVE goes on the face of the card, drawn without anything being opened, because a
 *     person stuck at the start of a job is not going to open a disclosure to find out where to
 *     start. `ChoreCard` already draws it and already announces it in the card's accessible name.
 *   • Everything else — the reason, the order, what finished looks like — is a `ChoreGuidance` the
 *     board composes UNDER the card. Never inside it: the whole card is the completion button, and
 *     a nested button is invalid markup that swallows its own taps.
 *
 * ⚠ **Steps never gate completion and must never look as though they do.** A chore with five steps
 * and none of them read is still one tap from done. There is no tick here, no count of what is
 * left, no progress and no state that could become one — the guarantee is structural, because the
 * model has no tick command and no tick event to build one out of, and nothing in this file may
 * imply a rule the model does not have. See `Planning/design/NEURODIVERGENCE.md` §5.2: it is only
 * safe to write down what finished looks like *because* Varde has no quality scoring.
 */

import type { ChoreStatus } from 'Components';

import { ChoreKind } from '../ChoreKind';
import type { QueryReach } from '../../queryReachState';
import type { BoardEntry } from './Board';

/**
 * What the household has said about a chore, minus the part that belongs on the card.
 *
 * The three fields are declared in the order they are drawn, and the order is the decision:
 *
 *   1. **`whyItMatters` first.** It is the answer to the question that arrives *before* the work —
 *      «hvorfor må jeg det?» — and somebody who opened this because she is stuck on *why* should not
 *      have to read a procedure to reach it. It is also the shortest of the three, so on a phone it
 *      is the one thing that is certainly above the fold after the tap. It is behind the tap rather
 *      than printed on every card because a reason nobody asked for is a reason being pressed, and a
 *      rationale that nags has stopped being autonomy support and become an argument.
 *   2. **`steps`.** Order, and nothing else.
 *   3. **`doneLooksLike` last**, because it is about the end.
 *
 * Absent fields are `undefined` rather than the server's empty-string sentinel, so a caller cannot
 * accidentally render a blank line where the household said nothing.
 */
export interface ChoreGuidance {
    /** Why the chore exists, in the household's own words — «Så vi kan spise sammen ved bordet». */
    readonly whyItMatters?: string;
    /** The order it goes in, as it was written. Empty is the normal case. */
    readonly steps: readonly string[];
    /** What the finished state looks like — «ingen tallerkener på benken». */
    readonly doneLooksLike?: string;
}

/** One entry on the board, resolved into everything a `ChoreCard` needs to draw itself. */
export interface BoardCard {
    /** The chore id as a string — the React key, and the handle every signal is keyed on. */
    id: string;
    /** The entry exactly as the server sent it. */
    entry: BoardEntry;
    /** What the card is doing right now. */
    status: ChoreStatus;
    /**
     * What this chore pays the member, or `undefined` for a Plikt.
     *
     * `undefined` and `0` are different statements and the card renders them differently: a Plikt
     * shows NO money at all, where `0 kr` would say "this one pays nothing" and invite exactly the
     * comparison with the oppdrag beside it that the plikt/oppdrag split exists to avoid.
     */
    reward: number | undefined;
    /** Levels still to climb before it unlocks. Zero for anything available. */
    levelsUntilUnlocked: number;
    /** The completion celebration is running on this card. */
    celebrating: boolean;
    /** The completion command is in flight. */
    busy: boolean;
    /** The completion came back rejected. The card shakes and stays exactly where it was. */
    failed: boolean;
    /**
     * Whether this card offers «Ikke i dag» beside its «done».
     *
     * Decided here rather than in the markup because it is the rule that keeps the affordance
     * honest: a control offering to set aside work that is already finished would let a child
     * "decline" something she has done, and nobody would notice. See {@link offersDecline}.
     */
    canDecline: boolean;
    /**
     * The one physical action that starts this chore, or `undefined` when nobody wrote one.
     *
     * Handed straight to `ChoreCard`, which draws it inside the card and folds it into the
     * accessible name. It is the only part of a description that is not behind a tap.
     */
    firstMove: string | undefined;
    /**
     * What the disclosure under this card holds, or `undefined` when it offers none.
     *
     * See {@link guidanceFor} for when a card offers one at all.
     */
    guidance: ChoreGuidance | undefined;
}

/** The board, in the three bands it is drawn in, top to bottom. */
export interface BoardGroups {
    /** Still to do, in the order the server sent them. */
    readonly due: readonly BoardCard[];
    /** Finished today. These sink to the bottom — they never disappear. */
    readonly done: readonly BoardCard[];
    /** Not available yet. The teasers that make levelling up mean something. */
    readonly locked: readonly BoardCard[];
}

/** What the board knows that the server does not yet. All optional; all keyed on the chore id. */
export interface BoardSignals {
    /** Completed locally and already re-ordered into "Done today". */
    settled?: readonly string[];
    /** Completed locally, celebrating, and still in place. */
    celebrating?: readonly string[];
    /** A completion the server rejected. */
    failed?: readonly string[];
    /** The chore whose `Complete` command is in flight. */
    busy?: string;
    /**
     * Set aside on this screen, and gone from today's board from the moment of the tap.
     *
     * Optimistic on purpose, and for a different reason than the completion signals are. The server
     * decides this too — `Chores/Board/Board.cs` reads `MemberSetAside` and drops the chore — but a
     * projection is eventually consistent, so the refresh that follows the command frequently still
     * carries the card. Waiting for the server would leave a chore sitting there after a child had
     * already said no to it, which is exactly the standing accusation the decline exists to remove.
     * A refusal that arrives late is a refusal that was not believed.
     */
    setAside?: readonly string[];
}

/** What today has produced so far. */
export interface DayTotals {
    /** How many chores were completed. */
    count: number;
    /** Experience earned. */
    experience: number;
    /** Kroner earned. Only oppdrag contribute; a plikt earns none by definition. */
    reward: number;
}

/** The chore id as the string every local signal is keyed on. */
export const choreIdOf = (entry: BoardEntry): string => entry.choreId.toString();

/**
 * Whether a chore is still out of reach.
 *
 * Read off `levelsUntilUnlocked` rather than comparing `unlocksAt` to a level the frontend holds a
 * copy of: the server already did the comparison, and two places computing the same rule is how
 * they come to disagree.
 */
export const isLocked = (entry: BoardEntry): boolean => entry.levelsUntilUnlocked > 0;

/**
 * What a chore pays, or `undefined` when money is not part of it.
 *
 * Keyed on the KIND rather than on `reward > 0`, so a badly-defined oppdrag worth nothing still
 * reads as paid work worth nothing — which is a definition mistake a parent can see and fix —
 * rather than being silently reclassified as a duty.
 */
export const rewardOf = (entry: BoardEntry): number | undefined =>
    entry.kind === ChoreKind.oppdrag ? entry.reward : undefined;

/**
 * Whether a card offers «Ikke i dag» beside its «done».
 *
 * Work still to do, and nothing else. The two exclusions are not symmetric and both matter:
 *
 *   • **Finished work.** Offering to set aside a chore that is already ticked would let a child
 *     "decline" something she has done and been paid for. It reads harmlessly on screen, the
 *     server would accept it — `DeclineValidator` deliberately refuses nothing — and
 *     `Board.SetAsideToday` would then keep showing the card anyway because completing wins. The
 *     result is a control that appears to do nothing, on the one card where the child has already
 *     succeeded. That is the failure nobody would report.
 *   • **Locked work.** A teaser is a preview of what levelling up makes possible, not a claim
 *     about today. There is nothing there to refuse, so offering a refusal would invent a demand
 *     in order to let her decline it.
 *
 * A celebrating card is excluded by the same test, because it reads as `'done'` for the 480 ms
 * before it settles — which is right: the answer has already been given.
 *
 * @param status What the card is doing right now.
 * @returns True when the card should draw the decline beside its completion.
 */
export const offersDecline = (status: ChoreStatus): boolean => status === 'due';

/**
 * A field the household actually filled in, or `undefined`.
 *
 * The server sends each of these as the concept's own sentinel — an empty string — for a chore
 * nobody has described, which is the honest wire shape and the wrong shape to render. The trim is
 * not defensive noise: none of the three fields carries a `NotEmpty` rule, deliberately, because an
 * empty value is how a parent clears one, so a field somebody typed a space into does reach here.
 */
const said = (value: string): string | undefined => (value.trim().length > 0 ? value : undefined);

/**
 * The first move, ready for the card, or `undefined` when the chore has none.
 *
 * Not gated on the card's status. `ChoreCard` already stops drawing the cue once a chore is done or
 * still locked — a hint about where to begin, under something with nothing left to begin, is an
 * instruction with nothing to instruct — and deciding it twice is how the two answers come to
 * disagree.
 */
export const firstMoveOf = (entry: BoardEntry): string | undefined => said(entry.firstMove);

/**
 * What a card's disclosure holds, or `undefined` when it should not offer one.
 *
 * Two conditions, and they are different kinds of thing:
 *
 *   • **There has to be something to open.** A chore carrying only a first move has nothing left
 *     once the card has drawn it, and a control that opens an empty panel is worse than no control:
 *     it is a promise of help that turns out to be nothing, offered to somebody who tapped it
 *     because she was stuck.
 *   • **The work has to be still to do.** The same test as {@link offersDecline}, and the same
 *     reasoning `ChoreCard` gives for hiding the first move: an order to work through, sitting under
 *     a chore that is finished or is not available yet, describes a job nobody is doing. On a done
 *     card it would also be the one part that had not been struck through.
 *
 * ⚠ Nothing about being finished is decided from the steps, in either direction. There is no count
 * of what is left, no "3 of 5", no dimming and no gate — the chore is one tap from done with every
 * step untouched, which is the whole reason the steps are safe to show at all.
 *
 * @param entry Today's entry, straight off `BoardEntry.ForMember`.
 * @param status What the card is doing right now.
 * @returns The three parts, or undefined when this card offers no disclosure.
 */
export const guidanceFor = (
    entry: BoardEntry,
    status: ChoreStatus
): ChoreGuidance | undefined => {
    if (status !== 'due') return undefined;

    const whyItMatters = said(entry.whyItMatters);
    const doneLooksLike = said(entry.doneLooksLike);

    // Taken as sent. `DescribeValidator` already refuses a blank step and caps the list at
    // `ChoreSteps.Most`, and re-deciding either here would be a second copy of a server rule that
    // only one of the two is localized.
    const steps = entry.steps;

    if (whyItMatters === undefined && doneLooksLike === undefined && steps.length === 0) {
        return undefined;
    }

    return { whyItMatters, steps, doneLooksLike };
};

/**
 * Sorts a board query result into the three bands, applying whatever the screen knows locally.
 *
 * @param entries Today's board, straight off `BoardEntry.ForMember`.
 * @param signals What has happened on this screen since the query last ran.
 * @returns The three groups, each in the server's order.
 */
export const buildBoard = (entries: readonly BoardEntry[], signals: BoardSignals = {}): BoardGroups => {
    const settled = signals.settled ?? [];
    const celebrating = signals.celebrating ?? [];
    const failed = signals.failed ?? [];
    const setAside = signals.setAside ?? [];

    const due: BoardCard[] = [];
    const done: BoardCard[] = [];
    const locked: BoardCard[] = [];

    for (const entry of entries) {
        const id = choreIdOf(entry);
        const isOutOfReach = isLocked(entry);

        // Celebrating counts as done for how the card LOOKS; only settled counts for where it SITS.
        const isCelebrating = celebrating.includes(id);
        const looksDone = entry.isDone || settled.includes(id) || isCelebrating;
        const sitsInDone = entry.isDone || settled.includes(id);

        // A chore set aside today leaves the board outright — no band, no grey card, no divider it
        // sinks under. Completing it wins, exactly as `Board.SetAsideToday` decides it server-side:
        // a chore set aside here and then ticked on another device comes back with `isDone` and is
        // shown, because "I changed my mind" must not be the one action the board refuses to draw.
        if (setAside.includes(id) && !looksDone) continue;

        const status: ChoreStatus = isOutOfReach ? 'locked' : looksDone ? 'done' : 'due';

        const card: BoardCard = {
            id,
            entry,
            status,
            reward: rewardOf(entry),
            levelsUntilUnlocked: entry.levelsUntilUnlocked,
            celebrating: isCelebrating,
            busy: signals.busy === id,
            failed: failed.includes(id),
            canDecline: offersDecline(status),
            firstMove: firstMoveOf(entry),
            guidance: guidanceFor(entry, status),
        };

        if (isOutOfReach) {
            locked.push(card);
        } else if (sitsInDone) {
            done.push(card);
        } else {
            due.push(card);
        }
    }

    return { due, done, locked };
};

/** The board as it is drawn, once the member's own cap has been applied to it. */
export interface CappedBoard {
    /** The three bands, with the due one cut to the cap. */
    readonly groups: BoardGroups;
    /**
     * Whether there is more of today's board than is currently drawn.
     *
     * A plain yes-or-no, and it is deliberately not a count. See {@link capBoard}.
     */
    readonly hasMore: boolean;
}

/**
 * Draws only as much of the day as the member asked to look at.
 *
 * ⚠ **A cap stops cards being drawn. It never takes work off the day**, and the difference is the
 * whole of this function. Every chore that is due is still on the board, still completable, still
 * worth exactly what it was worth — the rest are one tap away, and completing one of the drawn cards
 * lets the next in. The alternative, a cap that empties the day, would have the app choose which of
 * her chores counted today on a ranking she never agreed to and cannot see, and the ones it dropped
 * would be the ones she never had the chance to be paid for. `BoardCap`'s own remarks refuse the
 * neighbouring version of that — the app moving the cap on her behalf — for the same reason.
 *
 * ⚠ **Nothing here counts what is held back, and nothing may be added that could.** `hasMore` is a
 * boolean rather than a number precisely so that no caller can put «4 igjen» on the screen. A number
 * is a backlog, and this board has none: `Board.cs` computes the day fresh from a weekday mask every
 * morning, there is no overdue state, and there is nowhere for a catch-up list to accumulate. The
 * same reasoning `BoardGroups` gives for having exactly three bands.
 *
 * Only the due band is capped, and the two exclusions are not symmetric:
 *
 *   • **Done stays whole.** It is the record of what she has already got through, and hiding half of
 *     it would take away the part of the board that is purely reward. Done cards sink rather than
 *     vanish, everywhere.
 *   • **Locked stays whole.** Whether teasers are drawn at all is `ShowLockedWork`, which has its
 *     own switch and its own answer. Two settings deciding one band is how the two of them come to
 *     disagree.
 *
 * @param groups The three bands, already sorted by {@link buildBoard}.
 * @param cap How many due cards to draw. Anything below one means no cap at all — a board with
 * nothing on it is never what a member meant, so this fails towards showing too much.
 * @param showingEverything The member has asked for the rest of the board on this visit.
 * @returns The bands to draw, and whether anything is being held back.
 */
export const capBoard = (
    groups: BoardGroups,
    cap: number,
    showingEverything = false
): CappedBoard => {
    const uncapped = !Number.isFinite(cap) || cap < 1;

    if (uncapped || showingEverything || groups.due.length <= cap) {
        return { groups, hasMore: false };
    }

    return { groups: { ...groups, due: groups.due.slice(0, cap) }, hasMore: true };
};

/**
 * Whether a card's disclosure is open.
 *
 * The member's own tap always wins over her setting, and it wins in both directions: somebody who
 * asked for the steps on every card may still fold one away, and somebody who did not may still open
 * one. `undefined` — never touched on this visit — is what follows the setting.
 *
 * Expressed as "no answer yet" rather than seeded into a `useState` initial value because the
 * setting arrives from a query that has not answered on the first render. A `useState` seeded with
 * `false` would keep every card shut for the member who asked for them open, and there is nothing
 * later that would put it right.
 *
 * @param toggled What the member did to this card on this visit, or nothing.
 * @param opensByDefault What her settings say a card starts as.
 * @returns Whether to draw the panel open.
 */
export const guidanceIsOpen = (toggled: boolean | undefined, opensByDefault: boolean): boolean =>
    toggled ?? opensByDefault;

/**
 * Adds up a set of cards.
 * @param cards The cards to total — normally the `done` group.
 * @returns The count, the experience and the kroner.
 */
export const totalsFor = (cards: readonly BoardCard[]): DayTotals =>
    cards.reduce<DayTotals>(
        (totals, card) => ({
            count: totals.count + 1,
            experience: totals.experience + card.entry.experience,
            reward: totals.reward + (card.reward ?? 0),
        }),
        { count: 0, experience: 0, reward: 0 }
    );

/**
 * Whether the day is finished: work was done, and none is left.
 *
 * This is the state that earns the `'celebrate'` empty state rather than a grey one. An empty board
 * at five in the afternoon is the single best outcome the app has, and drawing it as "no items"
 * would throw the best moment of the day away.
 */
export const isDayComplete = (groups: BoardGroups): boolean =>
    groups.due.length === 0 && groups.done.length > 0;

/**
 * Whether there is no work on the board at all today — nothing due, and nothing done either.
 *
 * A day whose every card was set aside lands here, and it is deliberately indistinguishable from a
 * day the schedule left empty. Both are true statements: nothing is on the board. Telling them
 * apart would need a second empty state phrased about what the member declined, and that sentence
 * is a count of refusals with the number spelled out in words.
 */
export const isBoardBare = (groups: BoardGroups): boolean =>
    groups.due.length === 0 && groups.done.length === 0;

/** What the board knows about its own emptiness, beyond the cards themselves. */
export interface EmptyBoardClaim {
    /** The board query has come back at least once for this member. */
    readonly boardHasAnswered: boolean;
    /** The house has stopped answering. */
    readonly unreachable: boolean;
    /** The household has already explained this empty board its own way. */
    readonly hasPeriodBanner: boolean;
}

/**
 * Whether the board is allowed to say that nothing is on it today.
 *
 * ⚠ **An unanswered query and an empty Saturday are the same array**, and this is the guard between
 * them. `BoardEntry.ForMember`'s generated default value is `[]`, so a board query that has not
 * answered — or that failed at the transport and therefore never will (`queryReachState.ts`) —
 * hands the screen exactly what a genuinely quiet day hands it. Left alone, the screen reads that
 * silence as a fact and tells a seven-year-old she has no chores today: not a spinner she can see is
 * wrong, but a confident false statement she has no way to doubt.
 *
 * Measured in a browser before this existed: with the board query blocked and the other two
 * answering, the tablet showed «Ingenting står på tavla i dag. Tavla fylles på igjen i morgen.»
 * over a fully-drawn header. Nothing on screen suggested anything was wrong.
 *
 * It is the same refusal `Chores/Ceiling/weeklyCeilingState` makes about money — *"a figure that is
 * not there must not be reported as a zero"* — applied to the count of a child's work.
 *
 * `hasPeriodBanner` is the older half of the rule and unrelated to the wire: when the household has
 * declared itself away, the banner is the whole explanation, and two explanations for one empty
 * screen is worse than either.
 *
 * @param groups The three bands, after capping.
 * @param claim What the screen knows about where that emptiness came from.
 * @returns Whether to draw the "nothing today" state.
 */
export const mayClaimNothingToday = (groups: BoardGroups, claim: EmptyBoardClaim): boolean =>
    isBoardBare(groups) &&
    claim.boardHasAnswered &&
    !claim.unreachable &&
    !claim.hasPeriodBanner;

/**
 * The two per-member switches the board header has to consult before it draws anything.
 *
 * Declared structurally rather than importing `MemberProfile`, so this module keeps knowing nothing
 * about the Progression proxy — anything carrying the two flags satisfies it.
 */
export interface ChromePreferences {
    /** Whether this member plays the levelling game at all. */
    readonly showsLevels: boolean;
    /** Whether this member counts a streak. */
    readonly showsStreak: boolean;
}

/** What the board header is allowed to draw for a member. */
export interface BoardChrome {
    /** Whether to draw the streak flame. */
    readonly showsFlame: boolean;
    /** Whether to draw the level badge, the experience bar and the level-up line. */
    readonly showsLadder: boolean;
}

/**
 * Decides the header chrome from the member's preferences — **never from the numbers beside them.**
 *
 * ⚠ This exists because the board did it the other way round and nothing caught it. The server
 * zeroes `streak` and floors `level` for a member who has switched the game off, so a header
 * drawn from those values renders a permanently cold flame and a badge reading "Level 1" — the two
 * mechanics she declined, pinned above the fold on the wall tablet she passes every morning.
 * `ProfilePage` and `FamilyView` had always consulted the flags; the board, the surface she
 * actually uses, was the one that did not.
 *
 * The distinction the two cases below make is the whole point: a zero is not an absence. A member
 * who opted **in** and happens to be on nothing today still gets her flame, because a cold flame
 * she chose is a fact about her week, while a cold flame she never chose is an advertisement.
 */
export const boardChrome = (preferences: ChromePreferences): BoardChrome => ({
    showsFlame: preferences.showsStreak,
    showsLadder: preferences.showsLevels,
});

/** What the board draws instead of the board, when it cannot draw the board yet. */
export type BoardGate =
    /** Her answers are in hand. Draw it. */
    | 'board'
    /** Something is still on its way, and recently enough to be worth waiting for. */
    | 'waiting'
    /** Nothing is coming. Say so, and offer the way back. */
    | 'noAnswer';

/** What the page knows at the moment it decides. */
export interface BoardGateSignals {
    /** Her standing has arrived. The header cannot be drawn at all without it. */
    readonly profileHasLoaded: boolean;
    /** Her own settings have either arrived or stopped coming. */
    readonly shapeSettled: boolean;
    /** Whether everything the screen is short of is still plausibly on its way. */
    readonly reach: QueryReach;
}

/**
 * Whether to draw the board, keep waiting, or say the house is not answering.
 *
 * ── The ruling this encodes ──────────────────────────────────────────────────────────────────────
 *
 * *A board that is briefly wrong is recoverable; a board that never arrives is not.* That sentence
 * was already written on `BoardPage`, above a guard that let the board through on default
 * preferences as soon as the preferences query stopped performing. The guard is right and it was
 * defeated one layer down: Arc swallows a query's transport failure and leaves `isPerforming` true
 * for ever (`queryReachState.ts`), so a preferences query that **never came back** never stopped
 * performing, and the escape hatch written for exactly this case was closed for the case that
 * matters most. `reach` is what re-opens it.
 *
 * ── Why the profile is treated differently from the preferences ──────────────────────────────────
 *
 * Falling through on defaults is only honest where a default is a real answer. It is for the
 * preferences: every one of the twelve has a household default, and a member who asked for one card
 * seeing six is the recoverable wrongness the ruling licenses. It is not for the profile —
 * `MemberProfile`'s `defaultValue` is `{}`, so there is no level, no experience and no balance to
 * draw, and `BoardView` would render a header made of `undefined`. A wrong board is recoverable; an
 * invented one is not, so a missing profile gets the honest screen instead.
 *
 * ⚠ **`'waiting'` must never be reachable for ever.** That is the whole defect this closes, and the
 * only thing standing between it and a permanent spinner is that `reach` eventually stops being
 * `'waiting'` on its own. Any future condition added here has to be one that a deadline can end.
 *
 * @param signals What the page knows.
 * @returns Which of the three screens to draw.
 */
export const boardGate = (signals: BoardGateSignals): BoardGate => {
    if (signals.profileHasLoaded && signals.shapeSettled) return 'board';
    if (signals.reach !== 'unreachable') return 'waiting';

    return signals.profileHasLoaded ? 'board' : 'noAnswer';
};

/**
 * How large the board may draw the reward half, decided from the room the board actually has.
 *
 * `'full'` is the sizing UX.md → Child board describes: a 180 px level badge, a 140 px face and a
 * 50 px experience bar. `'compact'` is the same screen with the ornament reduced and nothing
 * removed.
 */
export type BoardDensity = 'full' | 'compact';

/**
 * The frame height, in CSS pixels, at or above which the board draws at `'full'` density.
 *
 * ⚠ **This is a measurement, not a preference, and it is not a breakpoint.** It is the sum of what
 * the full-size furniture costs plus one whole chore card, all measured in a browser on the kiosk
 * surface at 2026-08-11:
 *
 *     60   the shell's vertical kiosk padding
 *     295  the full-size header — 180 identity row, 20 gap, 95 experience bar and its line
 *     40   the two gaps between header, work and controls
 *     110  the way out, at the kiosk tap size
 *     220  one whole chore card
 *     ---
 *     725
 *
 * Below that the full-size furniture cannot leave a whole card on the screen, so drawing it is
 * spending the work's pixels on ornament. ⚠ Note what this excludes and why: the household door is
 * **not** in the sum, because it is not inside this frame — it is a sibling above the shell, and a
 * rule that had to know its height would be wrong the day the door changed. That is the exact
 * mistake a `max-height` on the shell made before, off by precisely the door's 130 px. The frame
 * measures itself.
 */
export const boardFullDensityFloor = 725;

/**
 * Picks the density for a board frame of the given height.
 *
 * @param frameHeight The height in CSS pixels of the box the board is drawn into, or `undefined`
 * before anything has been measured.
 *
 * ⚠ **An unmeasured frame draws `'compact'`, and the direction of that default is the decision.**
 * The compact furniture is legible and usable at every size this app runs at; the full furniture is
 * not — at 1024x600 it puts the way out below the fold entirely. So the honest failure of the
 * measurement is a header slightly smaller than it needed to be, never a screen a child cannot use.
 * Defaulting the other way makes a missing measurement indistinguishable from the defect this
 * function exists to end.
 */
export const boardDensityFor = (frameHeight: number | undefined): BoardDensity =>
    frameHeight !== undefined && frameHeight >= boardFullDensityFloor ? 'full' : 'compact';

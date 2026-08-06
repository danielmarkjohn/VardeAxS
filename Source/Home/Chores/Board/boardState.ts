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
 */

import type { ChoreStatus } from 'Components';

import { ChoreKind } from '../ChoreKind';
import type { BoardEntry } from './Board';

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

        const card: BoardCard = {
            id,
            entry,
            status: isOutOfReach ? 'locked' : looksDone ? 'done' : 'due',
            reward: rewardOf(entry),
            levelsUntilUnlocked: entry.levelsUntilUnlocked,
            celebrating: isCelebrating,
            busy: signals.busy === id,
            failed: failed.includes(id),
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

/** Whether there is no work on the board at all today — nothing due, and nothing done either. */
export const isBoardBare = (groups: BoardGroups): boolean =>
    groups.due.length === 0 && groups.done.length === 0;

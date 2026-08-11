/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning what the household looks after into the two groups a parent reads.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure, with structural inputs, so a spec builds a plain object without a `Guid` or an Arc runtime.
 *
 * Three decisions live here, and each one is a place a view would quietly get it wrong:
 *
 *   • **The grouping, and its language.** Two groups: the things that want doing, and the things
 *     that do not. Not "overdue" and "fine" — nothing here is late, because nothing was promised.
 *     The split exists so a parent does not have to scan twelve rows to find the one that matters.
 *   • **The order is the server's, and is deliberately not touched.** `UpkeepRound.Everything`
 *     returns items by name, and re-sorting the wants-doing group by how long it has been is the
 *     single most natural change to make here. It is refused: it ranks the household's failures with
 *     a neutral-sounding key and puts the most guilt-laden row where the eye lands first.
 *   • **The never sentinel never reaches a view.** "Never seen to" arrives as `DateOnly.MinValue`,
 *     which formats as `01.01.0001` and looks like a bug. It is resolved to `undefined` here so no
 *     component has to know the sentinel exists.
 *
 * ── What is deliberately absent ──────────────────────────────────────────────────────────────────
 *
 * No count of what wants doing, no months-elapsed, no ordering by neglect, and no severity. The
 * server sends `hasComeRound` as a boolean precisely so that an item three weeks past and an item
 * eight months past are indistinguishable by the time they reach a screen; deriving a magnitude here
 * from `lastSeenOn` and `cadence` would put back exactly what the backend refused to send, and this
 * module is the obvious place to do it. Do not.
 */

import type { DateOnlyLike } from 'Locales/dates';

/** Anything a `Guid`-typed field can arrive as. Only its string form is used here. */
export interface Identifiable {
    /** The id in its canonical string form. */
    toString(): string;
}

/** One thing the household looks after, as the wire delivers it. */
export interface UpkeepRoundLike {
    /** The thing. */
    readonly upkeepId: Identifiable;
    /** What it is called. */
    readonly title: string;
    /** Roughly how often it wants seeing to, in whole months. */
    readonly cadence: number;
    /** The day it was last seen to, or the never sentinel. */
    readonly lastSeenOn: DateOnlyLike;
    /** Whether it wants seeing to, as of today. */
    readonly hasComeRound: boolean;
    /** Whether nobody has ever recorded doing it. */
    readonly hasNeverBeenSeenTo: boolean;
}

/** One row on the screen. */
export interface UpkeepCard {
    /** The thing's id, in the form a command needs. */
    readonly id: string;
    /** What it is called. */
    readonly title: string;
    /** Roughly how often it wants seeing to, in whole months. */
    readonly cadence: number;
    /**
     * The day it was last seen to, or `undefined` when nobody ever has.
     *
     * Never the sentinel — see the module comment. A card either has a real past day to show or has
     * nothing, and the two read differently on the screen.
     */
    readonly lastSeenOn: DateOnlyLike | undefined;
}

/** The two groups the screen draws. */
export interface UpkeepGroups {
    /** The things that want seeing to, in the order the server sent them. */
    readonly wantsDoing: readonly UpkeepCard[];
    /** The things that do not, in the order the server sent them. */
    readonly resting: readonly UpkeepCard[];
}

/**
 * Turns one round into the row a screen draws.
 *
 * @param round The thing, as the wire delivered it.
 * @returns The row.
 */
const toCard = (round: UpkeepRoundLike): UpkeepCard => ({
    id: round.upkeepId.toString(),
    title: round.title,
    cadence: round.cadence,
    lastSeenOn: round.hasNeverBeenSeenTo ? undefined : round.lastSeenOn,
});

/**
 * Splits what the household looks after into the two groups the screen draws.
 *
 * @param rounds Everything the household looks after, as the server ordered it.
 * @returns The things that want doing, and the things that do not.
 */
export const groupUpkeep = (rounds: readonly UpkeepRoundLike[]): UpkeepGroups => ({
    wantsDoing: rounds.filter(round => round.hasComeRound).map(toCard),
    resting: rounds.filter(round => !round.hasComeRound).map(toCard),
});

/**
 * Whether the household looks after anything at all.
 *
 * @param rounds Everything the household looks after.
 * @returns True when the register is empty.
 *
 * @remarks
 * Distinguishes "nothing is written down" from "nothing wants doing", which are different sentences
 * on the screen. An empty register is an invitation to write the first thing down; a register where
 * everything is resting is the good state and says so quietly.
 */
export const hasNothingWrittenDown = (rounds: readonly UpkeepRoundLike[]): boolean =>
    rounds.length === 0;

/** What {@link upkeepGate} tells the screen to draw. */
export type UpkeepGate = 'register' | 'waiting' | 'noAnswer';

/** What {@link upkeepGate} needs to decide. */
export interface UpkeepGateSignals {
    /** Whether the register query has come back at least once. */
    hasAnswered: boolean;
    /** Whether anything at all is in hand to draw. */
    hasRounds: boolean;
    /** Whether the wait has gone on long enough to stop expecting an answer. */
    unreachable: boolean;
}

/**
 * Whether the register may be drawn at all, and what stands in for it when it may not.
 *
 * ⚠ **`Everything`'s default value is `[]`, so a query in flight, a query that failed at the
 * transport, and a household that has written nothing down are the same empty array** — and
 * {@link hasNothingWrittenDown} reports all three as an empty register. Measured in a browser on
 * `/parent/upkeep` with that one route blocked: «Ingenting skrevet opp ennå» over a household that
 * really holds *Bytte batteri i røykvarsleren*, offered underneath it as the example of the sort of
 * thing one might write down. The screen suggested the entry it was failing to show.
 *
 * {@link hasNothingWrittenDown} stays a pure statement about the rows it was handed and is right to
 * know nothing about transports; the refusal lives here, where the screen's own knowledge of
 * whether anything answered is available. Same split as `Routines/Catalog`'s `catalogGate`.
 *
 * @param signals What the screen knows.
 * @returns Whether to draw the register, a wait, or the house-is-not-answering screen.
 */
export const upkeepGate = (signals: UpkeepGateSignals): UpkeepGate => {
    if (signals.hasAnswered || signals.hasRounds) return 'register';

    return signals.unreachable ? 'noAnswer' : 'waiting';
};

/**
 * The day something nobody remembers doing carries on the wire.
 *
 * `SeenOn.Never` is `DateOnly.MinValue`, which is year one, and `TakeOn.cs` names it as the intended
 * value rather than a degenerate one. `Locales/dates.ts` reads the same value back and refuses to
 * render it, so the round trip is closed at both ends — the same call `Planning/Tasks/Add` makes with
 * `noDueDate`.
 */
export const neverSeenTo = '0001-01-01';

/** The form for writing down something new. */
export interface UpkeepDraft {
    /** What it is called. */
    readonly title: string;
    /** Roughly how often it wants seeing to, in whole months. Zero means nothing was chosen. */
    readonly cadence: number;
    /** The day it was last done, as `YYYY-MM-DD`, or empty when nobody remembers. */
    readonly lastSeenOn: string;
}

/** An untouched form. */
export const emptyUpkeepDraft: UpkeepDraft = { title: '', cadence: 0, lastSeenOn: '' };

/**
 * The day to put on the wire.
 *
 * @param draft The form as it stands.
 * @returns A `YYYY-MM-DD` day, or the never sentinel.
 *
 * @remarks
 * Anything that is not a whole day resolves to the sentinel rather than being sent as-is. A native
 * date input hands back partial values — `2026-08`, `2026` — while somebody is still typing, and
 * those reach the server as an unparseable date and earn a refusal about a request nobody meant to
 * make.
 */
export const lastSeenOnToSend = (draft: UpkeepDraft): string =>
    /^\d{4}-\d{2}-\d{2}$/.test(draft.lastSeenOn) ? draft.lastSeenOn : neverSeenTo;

/**
 * Whether the form holds enough to send.
 *
 * @param draft The form as it stands.
 * @returns True when there is a name and a cadence.
 *
 * @remarks
 * ⚠ **Gates on the two fields the server actually requires, and deliberately not on the third.**
 * "When was it last done" is optional — "nobody remembers" is the ordinary case and travels as the
 * sentinel — so a Save button that waited for a date would make an optional field compulsory in the
 * only place a person can see, which is exactly the defect D12 records: `Pin.WasGiven` accepted a
 * nullable and the form gated Save on typing a PIN anyway.
 *
 * The title is trimmed here only to decide whether the button is live. The length rule and the
 * cadence range belong to the server, which answers in the household's language; re-implementing
 * either here would be two rules that must agree forever.
 */
export const canWriteDown = (draft: UpkeepDraft): boolean =>
    draft.title.trim().length > 0 && draft.cadence > 0;

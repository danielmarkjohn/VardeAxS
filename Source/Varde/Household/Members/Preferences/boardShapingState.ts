/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * How much of the day a member wants to look at, and how much a card is allowed to say.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Two of the twelve dimensions `MemberPreferences` carries — `Steps` and `BoardCap` — decided here
 * once, so the settings screen that writes them and the board that obeys them cannot come to
 * disagree about what a stored number means. `BoardShapingSection` reads it to draw the controls;
 * `Chores/Board/BoardPage` reads it to shape the board.
 *
 * ⚠ No value import from `Components` here, and none may be added — see the same warning on
 * `memberPreferencesState`. There is also deliberately no value import of the generated
 * `Preferences` proxy: it pulls `@cratis/arc.react/queries` in behind it, and this module is loaded
 * by every one of its own spec files. `StepVisibility` is imported from its own generated
 * `./StepVisibility` file instead, which carries no such barrel behind it. `import type` erases and
 * is what {@link StepVisibility} is taken as; the numbers below are then checked against the enum by
 * the compiler, so renumbering it on the server is a build error here rather than a silent
 * repointing of everybody's settings.
 *
 * ── What a cap does to the cards it does not draw ───────────────────────────────────────────────
 *
 * **It stops drawing them. It never takes them off the day.** The board still holds every chore that
 * is due; the cap decides how many are on screen at once, and the rest are one tap away in a control
 * that is always in the same place.
 *
 * The rejected alternative was a cap that empties the day — the member asks for three, the board
 * shows three, and the other four are simply not there until tomorrow. It is a smaller change and it
 * is the wrong one twice over. It makes the app decide which of her chores mattered today, on a
 * ranking she never agreed to and cannot see; and the ones it drops are the ones she never had the
 * chance to be paid for. `BoardCap`'s own remarks already refuse the neighbouring version of this —
 * the app adjusting the cap on her behalf — for the same reason: a rule that changes what is there
 * without saying so is the opposite of predictability.
 *
 * ⚠ **And nothing anywhere says how many are behind the control.** Not a count, not a badge, not
 * «4 igjen». A number there is a backlog, and this product has none: `Chores/Board/Board.cs`
 * computes the day fresh from a weekday mask every morning, there is no overdue state and nowhere
 * for a catch-up list to accumulate. See `.ai/rules/domain.md`, the deliberate absences. The control
 * says only that there is more of today's board, which is true and carries no arithmetic about the
 * person reading it.
 *
 * ── Why the cap is honoured in the browser when its neighbours are honoured on the server ───────
 *
 * `ShowLevels`, `ShowLockedWork` and `StepVisibility.Never` are all applied in `Board.cs`, and the
 * reason given there is that a card filtered out client-side is a card that was still sent. That
 * reasoning does not transfer to the cap and applying it would break the feature: the cards a cap
 * holds back have to stay reachable within the same visit, so they have to be in the payload. A
 * server-side cap would make "show me the rest" a second round trip — a reveal that can fail, on the
 * day somebody has already told the app they are struggling.
 *
 * ── `BoardOrder` has no control here, on purpose ────────────────────────────────────────────────
 *
 * ⚠ `BoardOrder.Mine` is «an order the member arranged for themselves», and **there is nothing in
 * the model that could hold one**: no arrangement event, no per-member ordering read model, and no
 * command that would append one. Offering the choice would be the exact defect this whole change
 * exists to close — a switch the app cannot honour — one layer further in, because the member would
 * have chosen her own order and then watched the board ignore it.
 *
 * Giving it one is a modelling decision rather than a screen: it needs a fact ("Emily put the
 * washing-up above the bed") on the member's stream, a read model folding those facts into a
 * sequence, and an answer to what happens to a chore defined after she arranged the board. That is a
 * slice, and it is not this agent's to invent. Until it exists, `BoardOrder` stays at `Household`
 * for everybody and this module offers nothing that writes it.
 */

import type { PreferencesLike } from './memberPreferencesState';
import type { StepVisibility } from './StepVisibility';

/** How the steps are offered on a card, as the control names them. */
export type StepChoice = 'always' | 'onTap' | 'never';

/** How many cards the board draws at once, as the control names them. */
export type BoardCapChoice = 'one' | 'three' | 'six' | 'all';

/**
 * The stored number each step choice stands for.
 *
 * Typed as {@link StepVisibility} rather than `number`, which is the whole point of the table: the
 * compiler rejects a value the enum does not declare, so the day somebody adds a fourth tier this
 * file stops building instead of quietly writing a number the server refuses.
 */
export const stepVisibilityFor: Record<StepChoice, StepVisibility> = {
    always: 1,
    onTap: 2,
    never: 3,
};

/**
 * The cap a member gets before they change anything.
 *
 * The same six as `BoardCap.Default`, and the number `BoardCap.Nothing` resolves to — the server
 * says a cap of zero means no cap was ever stated, not a board with nothing on it.
 */
export const defaultBoardCap = 6;

/**
 * The cap that means "however many there are" — `BoardCap.All`, which is `int.MaxValue`.
 *
 * Written out rather than reached for through the proxy because `BoardCap` is a concept rather than
 * an enum, so it generates a bare `number` with no constants on it.
 */
export const everyCard = 2_147_483_647;

/** What each cap choice stores, smallest first. The order is the order they are drawn in. */
export const boardCapValues: Record<BoardCapChoice, number> = {
    one: 1,
    three: 3,
    six: defaultBoardCap,
    all: everyCard,
};

/** The choices in the order they are drawn, which is also the order ties are settled in. */
export const boardCapChoicesInOrder: readonly BoardCapChoice[] = [
    'one',
    'three',
    'six',
    'all',
];

/** The step choices in the order they are drawn: most on screen first, least last. */
export const stepChoicesInOrder: readonly StepChoice[] = ['always', 'onTap', 'never'];

/**
 * How many cards the board may draw, given what the member has stored.
 *
 * A cap of zero is `BoardCap.Nothing` — "nobody has stated one" — and the server's own resolver
 * turns that into {@link defaultBoardCap}. Anything else non-positive cannot be written by this app
 * and is read the same way, because a board with nothing on it is never what somebody meant.
 *
 * @param cap The stored cap, or nothing at all before the query has answered.
 * @returns The number of cards to draw at once.
 */
export const capInForce = (cap: number | undefined): number =>
    Number.isFinite(cap) && (cap as number) > 0 ? (cap as number) : defaultBoardCap;

/**
 * Which segment of the cap control is lit for a stored value.
 *
 * The nearest listed choice, settling a tie towards the *smaller* one: a member two cards away from
 * both answers asked for less of the board rather than more, and rounding her up would be the app
 * putting work back that she took away. Only the four listed values can be written from this screen,
 * so the nearest-match arm is for a record written by something else.
 *
 * @param cap The stored cap.
 * @returns The choice to draw as selected.
 */
export const boardCapChoiceOf = (cap: number): BoardCapChoice => {
    const stated = capInForce(cap);

    return boardCapChoicesInOrder.reduce((closest, candidate) =>
        Math.abs(boardCapValues[candidate] - stated) <
        Math.abs(boardCapValues[closest] - stated)
            ? candidate
            : closest,
    );
};

/**
 * Which segment of the steps control is lit for a stored value.
 *
 * Falls back to `onTap`, which is `Presentation.Default`'s answer and the only safe one: an
 * unrecognised value must not silently read as `never`, because that is the setting whose effect is
 * that the steps do not leave the server at all.
 *
 * @param steps The stored visibility.
 * @returns The choice to draw as selected.
 */
export const stepChoiceOf = (steps: number): StepChoice =>
    stepChoicesInOrder.find((choice) => stepVisibilityFor[choice] === steps) ?? 'onTap';

/**
 * Whether a card's disclosure starts open.
 *
 * `Always` is the only tier that opens anything: `OnTap` is the default and `Never` has already been
 * honoured on the server, which sends no steps at all.
 *
 * ⚠ The whole panel opens, not the steps alone. The panel is the unit — reason, steps, finished-when,
 * in that fixed order — and opening one section of it would give the member a panel with a different
 * shape from the one every other card offers, which is the one thing `NEURODIVERGENCE.md` §3.3 asks
 * a screen never to do. A member who wants the steps in front of her gets the sentence explaining
 * why the chore exists in front of her too, and nobody has ever asked for less of that.
 *
 * @param steps The stored visibility, or nothing at all before the query has answered.
 * @returns True when the board should draw the disclosure already open.
 */
export const opensStepsByDefault = (steps: number | undefined): boolean =>
    steps === stepVisibilityFor.always;

/**
 * The whole record, with the steps choice moved.
 *
 * ⚠ **`Set` replaces every dimension at once — it is deliberately not a delta.** So the eleven
 * dimensions this control does not own travel back exactly as they arrived. Building the payload
 * from defaults instead would reset a member's celebration tier and board cap the first time she
 * touched the steps. `withGameSetting` is the same shape for the same reason.
 *
 * @param current The settings in force.
 * @param choice What the member chose.
 * @returns Every dimension, ready to send.
 */
export const withStepChoice = (
    current: PreferencesLike,
    choice: StepChoice,
): PreferencesLike => ({
    ...current,
    steps: stepVisibilityFor[choice],
});

/**
 * The whole record, with the cap moved.
 *
 * ⚠ Every other dimension travels back untouched, for the reason on {@link withStepChoice}.
 *
 * @param current The settings in force.
 * @param choice What the member chose.
 * @returns Every dimension, ready to send.
 */
export const withBoardCapChoice = (
    current: PreferencesLike,
    choice: BoardCapChoice,
): PreferencesLike => ({
    ...current,
    boardCap: boardCapValues[choice],
});

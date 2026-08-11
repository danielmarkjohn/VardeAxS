/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Which parts of the game a member has taken on, and what it takes to change one.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Decision D11 rules that the levelling game is declinable per member — the streak off by default,
 * and levels a switch where off means everything unlocks. The backend has honoured all of that from
 * the day it was written: `MemberPreferences` stores it, `UnlockLadder.IsUnlocked` opens the whole
 * catalogue to a member who has switched levels off, and `Board`, `Showcase`, `Claim` and
 * `MemberProfile` each read the member's own answer. Nothing could set it. This module is the half
 * that was missing.
 *
 * ⚠ No value import from `Components` here, and none may be added. The barrel reaches
 * `primereact/dropdown` as a directory import that Node's ES resolver rejects under Vitest, so a
 * single value import would stop every spec file that imports this module from LOADING — which is
 * counted nowhere and shows up only as the file count dropping.
 */

/**
 * A member's settings, as this module needs to read them.
 *
 * Structural rather than the generated `MemberPreferences` class, so a spec states the two fields it
 * is about and nothing else.
 */
export interface PreferencesLike {
    /** How much a completion is allowed to move on screen. */
    readonly celebration: number;
    /** Whether to reduce motion beyond what the operating system asks for. */
    readonly motion: number;
    /** How saturated the colours are. */
    readonly palette: number;
    /**
     * Which colours the app is drawn in.
     *
     * Orthogonal to {@link palette}: this says *which* colours, that says *how much* of them. The
     * server normalises the unset sentinel away before it reaches here, so this is always a real
     * look.
     */
    readonly look: number;
    /** Whether time reads as a routine anchor, a clock, or both. */
    readonly timeDisplay: number;
    /** When a chore's steps are on screen. */
    readonly steps: number;
    /** How many cards the member wants on the board at once. */
    readonly boardCap: number;
    /** Whether the board follows the household's order or the member's own. */
    readonly boardOrder: number;
    /** Whether the member is in the levelling game at all. */
    readonly showLevels: boolean;
    /** Whether the streak is shown. */
    readonly showStreak: boolean;
    /** Whether locked chores appear as teasers. */
    readonly showLockedWork: boolean;
    /** Whether the money a parent still owes is shown. */
    readonly showMoneyWaiting: boolean;
    /** Whether steps carry a tick box. */
    readonly tickSteps: boolean;
}

/**
 * The four switches under "what I want to see", in the order they are drawn.
 *
 * All four are read, and by name: `showLevels` by `Chores/Board`, `Rewards/Showcase`,
 * `Rewards/Claim` and `Progression/Profile`; `showStreak` by `Progression/Profile`; `showLockedWork`
 * by `Chores/Board`; `showMoneyWaiting` by `Progression/Profile` through `Tally.AsSeenBy`.
 *
 * `money` is last because the first three are one thought — how much of the levelling game a member
 * wants — and it is not part of that game at all. It sits in this card rather than beside the
 * sensory rows because the card asks "what do I want to see", which is exactly what it answers.
 *
 * ── What used to be written here, and what was wrong with it ─────────────────────────────────────
 *
 * ⚠ **This comment used to say that the other nine dimensions were "left out on purpose" because
 * "nothing in the codebase reads them yet". The rule it stated is right and stands; the list was a
 * snapshot, and it went stale without anything going red.** The rule: a switch for a setting nothing
 * honours is worse than no switch — it is a promise the app quietly breaks, and it teaches a member
 * that the settings screen is decorative. Nothing here may be added before something reads it.
 *
 * What decayed was the inventory. Three of the nine had already gained a consumer, and the sentence
 * kept reading as if none had, which is the worse failure of the two: a reader checking whether a
 * dimension was reachable would have believed a paragraph rather than the tree. The state of the
 * twelve as of this change:
 *
 *  - `showLevels`, `showStreak`, `showLockedWork` — switch here, honoured on the server.
 *    ⚠ `showLockedWork` is the row this screen labels **`comingSoon`**, and that one alias has cost
 *    more than it should: the standing defect record listed a `ShowComingSoon` beside it as a
 *    twelfth, control-less dimension, which made the same field appear twice — once as done and once
 *    as missing — and is why the record's prose said "nine of twelve" over a table that accounts for
 *    twelve. There is no such field. `grep -rn 'showComingSoon'` over `Source/Varde` finds nothing
 *    but this paragraph, and the same grep for `showLockedWork` finds twenty-five lines, so the
 *    pattern can match the shape it is looking for.
 *  - `celebration`, `motion`, `palette` — switch in `memberPresentationState.ts` beside this file,
 *    honoured through `<html>` attributes and `tokens.css` section 7.
 *  - `steps`, `boardCap`, `boardOrder` — the board-shaping set, and not this module's to speak for.
 *    `steps` is honoured by `Chores/Board`, which stops sending the steps at all for
 *    `StepVisibility.Never`, so "off" is an absence rather than a filter applied in the browser.
 *  - `showMoneyWaiting` — switch here, honoured by `Progression/Profile`. ⚠ **Honoured on her own
 *    screens and nowhere else**, and the narrowness is now a ruling rather than a question left open.
 *    `Tally.AsSeenBy` zeroes `Owed` for the member reading her own profile, which covers the progress
 *    screen and the board header at once — the header draws the coin only when the figure is above
 *    zero. `MemberProfile.Everyone` does not apply it, so a parent's household overview is exactly
 *    what it was, on purpose: the figure is a debt a parent owes her, and hiding a debt from the
 *    person who has to pay it serves forgetting rather than the child. That is the line against
 *    `showLevels` and `showStreak` beside it — those govern *the game*, so leaving the game leaves it
 *    everywhere, while this governs a figure on a screen and therefore governs that screen. Widening
 *    it is a product change, not a consistency fix.
 *  - `tickSteps` — **still nothing at either end**, and may belong in the removed column rather than
 *    the unbuilt one: there is no tick command and no tick event for a chore's steps, deliberately,
 *    which is what keeps steps from gating completion — so there is nothing for the preference to
 *    switch on.
 *  - `timeDisplay` — **has no consumer and deliberately gets no switch yet.** It is the one
 *    dimension whose consumer cannot be built rather than has not been: `AnchorWithClock` shows
 *    «Etter frokost · ca. 08:15», and no clock time exists for an anchor to carry. `Routines/Anchor`
 *    forbids one in as many words — *"do not add a clock-time member, and do not add a time-of-day
 *    field beside this"* — because the moment a routine can say 08:00 it will. The only clock times
 *    in the model are on calendar events, where they are the event's own fact rather than a reading
 *    of an anchor. So honouring it needs a household anchor-time table first, which is a slice and a
 *    product decision, not a settings row. Until then the correct state is a stored dimension with
 *    no control, and this paragraph rather than a switch that does nothing.
 *
 * The standing record is
 * `Planning/backlog/DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md`.
 */
export type GameSetting = 'levels' | 'streak' | 'comingSoon' | 'money';

/** One switch, as the view draws it. */
export interface GameSettingRow {
    /** Which setting this row is. */
    readonly setting: GameSetting;
    /** Whether it is currently on. */
    readonly on: boolean;
    /**
     * Whether flipping it would change anything today.
     *
     * False only for `comingSoon` while levels are off, because there is then nothing locked for a
     * teaser to preview — `UnlockLadder.IsUnlocked` has already opened the whole catalogue. Drawing
     * it as live would be a lie about what the tap does.
     */
    readonly inEffect: boolean;
}

/**
 * Whether the preferences query has actually answered.
 *
 * The generated query's `defaultValue` is `{}`, so the first render of the screen gets a record
 * whose every field is `undefined`. `celebration` is the honest probe: the resolver never returns
 * `CelebrationLevel.None`, so anything other than a positive number means "not answered yet" and
 * never "this member chose nothing".
 *
 * ⚠ This gate is load-bearing rather than cosmetic. `Set` replaces the whole record, so sending one
 * built from an unanswered query would post `celebration: undefined` — which the server refuses with
 * `Preferences_CelebrationMustBeChosen`, and which would look to the member like the switch is
 * broken.
 *
 * @param preferences The settings as the query returned them.
 * @returns True once a real record is in hand.
 */
export const hasResolved = (
    preferences: PreferencesLike | undefined
): preferences is PreferencesLike =>
    typeof preferences?.celebration === 'number' && preferences.celebration > 0;

/**
 * The switches to draw, in a fixed order that never changes between visits.
 *
 * @param preferences The settings in force, or nothing while the query is in flight.
 * @returns One row per switch, or none until the settings have arrived.
 */
export const gameSettingRows = (
    preferences: PreferencesLike | undefined
): readonly GameSettingRow[] => {
    if (!hasResolved(preferences)) return [];

    return [
        { setting: 'levels', on: preferences.showLevels, inEffect: true },
        { setting: 'streak', on: preferences.showStreak, inEffect: true },
        {
            setting: 'comingSoon',
            on: preferences.showLockedWork,
            inEffect: preferences.showLevels,
        },
        // Always live. Unlike the teaser switch there is no state of the household in which this one
        // changes nothing: a member who is owed nothing today will be owed something eventually, and
        // a row that went inert on a quiet week would read as broken rather than as considerate.
        { setting: 'money', on: preferences.showMoneyWaiting, inEffect: true },
    ];
};

/**
 * The whole record, with one switch moved.
 *
 * ⚠ **`Set` replaces every dimension at once — it is deliberately not a delta** (see the remarks on
 * the command). So moving one switch still has to send all twelve, and the eleven this function is
 * not about have to travel back exactly as they arrived. Building the payload from defaults instead
 * would silently reset a member's board cap and board order the first time they touched the streak.
 * `withSensorySetting` in `memberPresentationState.ts` is the same shape for the other half of the
 * panel, and the two compose because both spread `current`.
 *
 * Turning levels off does **not** also clear `showLockedWork` here, on purpose. The board already
 * shows nothing locked while levels are off, so forcing it would change a stored answer to no visible
 * effect — and turning levels back on has to restore the member's own teaser choice, not a value this
 * function invented on the way past.
 *
 * @param current The settings in force.
 * @param setting Which switch was moved.
 * @param on What it was moved to.
 * @returns Every dimension, ready to send.
 */
export const withGameSetting = (
    current: PreferencesLike,
    setting: GameSetting,
    on: boolean
): PreferencesLike => ({
    ...current,
    showLevels: setting === 'levels' ? on : current.showLevels,
    showStreak: setting === 'streak' ? on : current.showStreak,
    showLockedWork: setting === 'comingSoon' ? on : current.showLockedWork,
    showMoneyWaiting: setting === 'money' ? on : current.showMoneyWaiting,
});

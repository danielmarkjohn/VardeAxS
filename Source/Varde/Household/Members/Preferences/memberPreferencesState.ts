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
 * The three switches this screen offers, in the order they are drawn.
 *
 * ⚠ **Three, out of the twelve dimensions `MemberPreferences` carries — and the other nine are left
 * out on purpose.** Nothing in the codebase reads them yet: `Celebration`, `Motion`, `Palette`,
 * `TimeDisplay`, `Steps`, `BoardCap`, `BoardOrder`, `ShowMoneyWaiting` and `TickSteps` are stored,
 * projected and shipped to the browser, and no screen consults any of them. A switch for a setting
 * nothing honours is worse than no switch: it is a promise the app quietly breaks, and it teaches a
 * member that the settings screen is decorative. Add one here on the day something reads it, and not
 * before.
 *
 * These three are read, and by name: `showLevels` by `Chores/Board`, `Rewards/Showcase`,
 * `Rewards/Claim` and `Progression/Profile`; `showStreak` by `Progression/Profile`; `showLockedWork`
 * by `Chores/Board`.
 */
export type GameSetting = 'levels' | 'streak' | 'comingSoon';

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
    ];
};

/**
 * The whole record, with one switch moved.
 *
 * ⚠ **`Set` replaces every dimension at once — it is deliberately not a delta** (see the remarks on
 * the command). So a screen offering three switches still has to send all twelve, and the nine it
 * does not show have to travel back exactly as they arrived. Building the payload from defaults
 * instead would silently reset a member's celebration tier, board cap and board order the first time
 * they touched the streak.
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
});

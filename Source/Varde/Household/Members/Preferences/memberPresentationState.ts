/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * How loud one member's app is allowed to be, and how that reaches a pixel.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The sensory half of `MemberPreferences`. `memberPreferencesState.ts` beside this one owns the
 * three switches for the levelling game (decision D11); this one owns the three that decide how much
 * the app moves and how saturated it is. They are separate modules because they answer different
 * questions to different people: the game switches are about what a member is willing to be part of,
 * and these are about what a member can tolerate today.
 *
 * ⚠ No value import from `Components` here, and none may be added — the barrel reaches
 * `primereact/dropdown` as a directory import that Node's ES resolver rejects under Vitest, so one
 * would stop every spec file that imports this module from LOADING rather than failing. The
 * generated enums below are the right kind of value import: they come from the proxy, which is a
 * pure function of the C# and pulls in nothing.
 *
 * ── Why these three and not four ─────────────────────────────────────────────────────────────────
 *
 * `TimeDisplay` is the fourth sensory dimension and it is deliberately absent, both from this module
 * and from the settings panel. It is not "not built yet" and not "should be removed" — it is blocked
 * on data the model does not hold. See the note in `memberPreferencesState.ts`.
 */

import { CelebrationLevel, MotionPreference, Palette } from './Preferences';
import type { PreferencesLike } from './memberPreferencesState';

/**
 * How much a completion is allowed to move on screen, as `tokens.css` section 7 spells it.
 *
 * A string rather than the generated numeric enum, because what leaves this module is an HTML
 * attribute value. The mapping happens once, here, so no component ever compares an integer.
 */
export type CelebrationTier = 'full' | 'quiet' | 'still';

/**
 * Everything the presentation layer needs, resolved out of the wire shape.
 *
 * Booleans rather than the two-valued enums for motion and palette, because both are asymmetric:
 * there is one state that changes the app and one that leaves it alone, and modelling that as a pair
 * invites a rule keyed on the "off" value — which for motion would be a way to re-enable motion the
 * operating system switched off. See {@link applyMotionPreference} in `DesignSystem/useTheme`.
 */
export interface MemberPresentation {
    /** Reduce motion regardless of what the operating system asks for. */
    readonly reduceMotion: boolean;
    /** How much a completion is allowed to move. */
    readonly celebration: CelebrationTier;
    /** Draw the identity, status and progression colours at reduced chroma. */
    readonly lowStimulus: boolean;
}

const tiersByLevel: Readonly<Record<number, CelebrationTier>> = {
    [CelebrationLevel.full]: 'full',
    [CelebrationLevel.quiet]: 'quiet',
    [CelebrationLevel.still]: 'still',
};

/**
 * What the app should look like for this member, or nothing until the query has answered.
 *
 * ⚠ The same `celebration > 0` probe `hasResolved` uses, and for the same reason: the generated
 * query's `defaultValue` is `{}`, so the first render holds a record whose every field is
 * `undefined`. Reading that as a presentation would paint `celebration: undefined` — which is not a
 * tier, and which would make the whole panel look like it had answered when it had not.
 *
 * @param preferences The settings as the query returned them.
 * @returns The presentation in force, or `undefined` while nothing has arrived.
 */
export const presentationOf = (
    preferences: PreferencesLike | undefined
): MemberPresentation | undefined => {
    const tier = preferences === undefined ? undefined : tiersByLevel[preferences.celebration];
    if (preferences === undefined || tier === undefined) return undefined;

    return {
        reduceMotion: preferences.motion === MotionPreference.reduced,
        celebration: tier,
        lowStimulus: preferences.palette === Palette.lowStimulus,
    };
};

/** The three rows this half of the panel draws, in the order they are drawn. */
export type SensorySetting = 'celebration' | 'motion' | 'palette';

/**
 * Every choice any sensory row offers, as one flat union.
 *
 * ⚠ **The seven names are globally distinct, and that is a constraint rather than a coincidence.**
 * A flat union is what lets one `SegmentedControl`, one label lookup and one handler serve all three
 * rows without a cast anywhere, and it is what makes the label switch below exhaustive — add a tier
 * and the compiler names every place that has to learn about it. Reusing a word across two rows
 * would take all of that away silently, so if a future value collides, rename it rather than
 * loosening the type.
 */
export type SensoryChoice =
    | CelebrationTier
    | 'fromSystem'
    | 'reduced'
    | 'standard'
    | 'lowStimulus';

/** One sensory row, as the view draws it. */
export interface SensorySettingRow {
    /** Which setting this row is. */
    readonly setting: SensorySetting;
    /** Which choice is in force. */
    readonly choice: SensoryChoice;
    /** Every choice, in the order they are drawn. */
    readonly choices: readonly SensoryChoice[];
}

/**
 * The sensory rows to draw, in a fixed order that never changes between visits.
 *
 * ⚠ **Every row is ordered loudest-first, and that ordering is a decision rather than a habit.** The
 * quietest option is the one a member reaches for on the worst day, and the last segment in a row is
 * the one furthest from the edge of a tablet held in one hand. Ordering them the other way would put
 * the choice that matters most under the most pressure exactly where it is hardest to hit. It also
 * means every row reads left-to-right as "more" to "less", so the three of them are one gesture
 * rather than three unrelated widgets.
 *
 * There is no `inEffect` here, unlike the game rows: all three of these change something on every
 * screen, always. A row that could be inert would be drawn disabled rather than hidden — the panel
 * must not change shape between visits — but none of them can.
 *
 * @param preferences The settings in force, or nothing while the query is in flight.
 * @returns One row per sensory setting, or none until the settings have arrived.
 */
export const sensorySettingRows = (
    preferences: PreferencesLike | undefined
): readonly SensorySettingRow[] => {
    const presentation = presentationOf(preferences);
    if (presentation === undefined) return [];

    return [
        {
            setting: 'celebration',
            choice: presentation.celebration,
            choices: ['full', 'quiet', 'still'],
        },
        {
            setting: 'motion',
            choice: presentation.reduceMotion ? 'reduced' : 'fromSystem',
            choices: ['fromSystem', 'reduced'],
        },
        {
            setting: 'palette',
            choice: presentation.lowStimulus ? 'lowStimulus' : 'standard',
            choices: ['standard', 'lowStimulus'],
        },
    ];
};

/**
 * The whole record, with one sensory choice moved.
 *
 * ⚠ **`Set` replaces every dimension at once — it is deliberately not a delta**, which is why this
 * spreads `current` rather than building a payload. It is the same rule `withGameSetting` follows,
 * and the same failure if it is broken: a member who changes her palette would silently lose her
 * board cap, her board order and her streak choice, and nothing would tell her.
 *
 * The `switch` is exhaustive over {@link SensoryChoice} and every arm names its own dimension, so
 * the two facts that could otherwise drift — which choices exist, and which dimension each one
 * belongs to — are stated in exactly one place.
 *
 * @param current The settings in force.
 * @param choice What the member tapped.
 * @returns Every dimension, ready to send.
 */
export const withSensoryChoice = (
    current: PreferencesLike,
    choice: SensoryChoice
): PreferencesLike => {
    switch (choice) {
        case 'full':
            return { ...current, celebration: CelebrationLevel.full };
        case 'quiet':
            return { ...current, celebration: CelebrationLevel.quiet };
        case 'still':
            return { ...current, celebration: CelebrationLevel.still };
        case 'fromSystem':
            return { ...current, motion: MotionPreference.fromSystem };
        case 'reduced':
            return { ...current, motion: MotionPreference.reduced };
        case 'standard':
            return { ...current, palette: Palette.standard };
        case 'lowStimulus':
            return { ...current, palette: Palette.lowStimulus };
    }
};

/**
 * A presentation packed small enough to keep beside the member id.
 *
 * Three words rather than the record itself: what is stored is a cache of an answer the server owns,
 * and the smaller and dumber it is the less there is to migrate when the enums grow a value.
 * `MemberPresentationContext` owns the storage and explains why any of it is cached at all.
 */
export type CachedPresentation = string;

/**
 * Packs a presentation for storage.
 *
 * @param presentation The presentation to store.
 * @returns The stored form.
 */
export const packPresentation = (presentation: MemberPresentation): CachedPresentation =>
    [
        presentation.celebration,
        presentation.reduceMotion ? 'reduced' : 'fromSystem',
        presentation.lowStimulus ? 'lowStimulus' : 'standard',
    ].join('|');

/**
 * Reads a packed presentation back, refusing anything it does not recognise.
 *
 * ⚠ **Anything unrecognised returns `undefined` rather than a default.** A stored value from an older
 * build, a half-written entry, or a key another tab owns must degrade to "we do not know yet" — at
 * which point the query answers a moment later and the app is correct. Substituting a default here
 * would paint a member's screen with somebody's guess and never correct it, because a guess and an
 * answer are indistinguishable once they are both in a variable.
 *
 * @param packed The stored form, or nothing when there is no entry.
 * @returns The presentation, or `undefined` when it cannot be trusted.
 */
export const unpackPresentation = (
    packed: string | undefined
): MemberPresentation | undefined => {
    const [celebration, motion, palette] = (packed ?? '').split('|');

    if (celebration !== 'full' && celebration !== 'quiet' && celebration !== 'still') {
        return undefined;
    }
    if (motion !== 'fromSystem' && motion !== 'reduced') return undefined;
    if (palette !== 'standard' && palette !== 'lowStimulus') return undefined;

    return {
        celebration,
        reduceMotion: motion === 'reduced',
        lowStimulus: palette === 'lowStimulus',
    };
};

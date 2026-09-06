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
 * generated enums below are the right kind of value import, and each is taken from its own
 * generated file (`./CelebrationLevel`, `./Look`, `./MotionPreference`, `./Palette`) rather than the
 * `Preferences` barrel: each is a pure function of the C# and pulls in nothing else behind it,
 * unlike the barrel, which pulls `@cratis/arc.react/queries` in with it.
 *
 * ── Why these three and not four ─────────────────────────────────────────────────────────────────
 *
 * `TimeDisplay` is the fourth sensory dimension and it is deliberately absent, both from this module
 * and from the settings panel. It is not "not built yet" and not "should be removed" — it is blocked
 * on data the model does not hold. See the note in `memberPreferencesState.ts`.
 */

import type { LookName } from 'DesignSystem';

import { CelebrationLevel } from './CelebrationLevel';
import { Look } from './Look';
import type { PreferencesLike } from './memberPreferencesState';
import { MotionPreference } from './MotionPreference';
import { Palette } from './Palette';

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
    /**
     * Which colours the app is drawn in.
     *
     * ⚠ **Orthogonal to {@link lowStimulus}, and the two must never be folded together.** This one
     * says *which* colours; that one says *how much* of them. A member who needs low stimulus and
     * likes pink gets both, and a single fused setting would make her choose.
     */
    readonly look: LookName;
}

const tiersByLevel: Readonly<Record<number, CelebrationTier>> = {
    [CelebrationLevel.full]: 'full',
    [CelebrationLevel.quiet]: 'quiet',
    [CelebrationLevel.still]: 'still',
};

/**
 * The attribute value for each look.
 *
 * `Look.none` is deliberately absent. The server normalises it away in `MemberPreferences.Look`
 * before it can ever reach a browser, so a lookup miss here means something upstream stopped
 * normalising — and answering `undefined` lets {@link presentationOf} report "not resolved" rather
 * than painting a guess.
 */
const looksByValue: Readonly<Record<number, LookName>> = {
    [Look.blueberry]: 'blueberry',
    [Look.rose]: 'rose',
    [Look.fjord]: 'fjord',
    [Look.sand]: 'sand',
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
    preferences: PreferencesLike | undefined,
): MemberPresentation | undefined => {
    const tier =
        preferences === undefined ? undefined : tiersByLevel[preferences.celebration];
    if (preferences === undefined || tier === undefined) return undefined;

    return {
        reduceMotion: preferences.motion === MotionPreference.reduced,
        celebration: tier,
        lowStimulus: preferences.palette === Palette.lowStimulus,
        // ⚠ Falls back rather than refusing, unlike the tier above. The tier is the probe for "has
        // this record answered at all", so an unrecognised one has to mean "not yet"; by the time we
        // are here that question is settled, and a look this build does not know about — a record
        // written by a newer build, on a device that has not reloaded — should paint the base accent
        // rather than take the whole presentation down with it.
        look: looksByValue[preferences.look] ?? 'blueberry',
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
    preferences: PreferencesLike | undefined,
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
    choice: SensoryChoice,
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
 * Every look, in the order the picker draws them.
 *
 * ⚠ **All four, always, for everybody, from the first day.** None is earned, none expires, none is
 * seasonal, and none is visible-but-locked. A locked look a child can see and cannot have is a
 * visible ranking — see the remarks on the `Look` enum, and `for_Look/` in the backend, which fails
 * the build if the type ever reaches the progression or rewards machinery.
 *
 * Blåbær first because it is the app as it already is, and the rest by nothing more meaningful than
 * how they sit beside each other. There is deliberately no "recommended" and no ordering that could
 * be read as one being the proper choice.
 */
export const lookChoices: readonly LookName[] = ['blueberry', 'rose', 'fjord', 'sand'];

const valuesByLook: Readonly<Record<LookName, Look>> = {
    blueberry: Look.blueberry,
    rose: Look.rose,
    fjord: Look.fjord,
    sand: Look.sand,
};

/**
 * The whole record, with the look changed.
 *
 * Spreads `current` for the same reason {@link withSensoryChoice} does: `Set` replaces every
 * dimension at once and is deliberately not a delta, so a member changing her colours would otherwise
 * silently lose her board cap, her board order and her streak choice.
 *
 * @param current The settings in force.
 * @param look What the member tapped.
 * @returns Every dimension, ready to send.
 */
export const withLook = (current: PreferencesLike, look: LookName): PreferencesLike => ({
    ...current,
    look: valuesByLook[look],
});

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
        presentation.look,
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
    packed: string | undefined,
): MemberPresentation | undefined => {
    const [celebration, motion, palette, look] = (packed ?? '').split('|');

    if (celebration !== 'full' && celebration !== 'quiet' && celebration !== 'still') {
        return undefined;
    }
    if (motion !== 'fromSystem' && motion !== 'reduced') return undefined;
    if (palette !== 'standard' && palette !== 'lowStimulus') return undefined;

    // ⚠ A three-word entry written by the build before looks existed is REFUSED rather than defaulted,
    // which is the rule this whole function follows: anything unrecognised means "we do not know yet",
    // never "here is a guess". Defaulting to Blåbær here would paint the wrong accent on the first
    // frame after an upgrade for every member who had chosen one — and it would look exactly like an
    // answer, so nothing downstream could tell it from the real one. The query lands a moment later
    // and paints correctly; the cost of refusing is one flash, once, per member per device.
    if (look !== 'blueberry' && look !== 'rose' && look !== 'fjord' && look !== 'sand') {
        return undefined;
    }

    return {
        celebration,
        reduceMotion: motion === 'reduced',
        lowStimulus: palette === 'lowStimulus',
        look,
    };
};

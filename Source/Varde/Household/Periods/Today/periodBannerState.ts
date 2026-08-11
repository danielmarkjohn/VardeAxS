/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Whether a screen says anything about the day, and which sentence it says.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure, so the one decision worth pinning is pinned without a DOM: **a holiday at home puts nothing
 * on the chore board.** `Ferie` leaves the board completely alone — the house is still here and so
 * is the washing-up — so a banner over a full board would be explaining away work that is still
 * doable and still on it. The rule is one `if` and it is exactly the sort of `if` that gets
 * "simplified" into `period.isInForce &&` by somebody reading only the view.
 *
 * ⚠ Nothing here maps a kind to a behaviour, because nothing here knows the kind. `PeriodToday`
 * carries what the period *does* — `emptiesTheDay` and `suppressesAfterSchool` — resolved on the
 * server by the one function that also settles an overlap. A second copy of that mapping in the
 * browser is how two screens a child can see at once come to disagree about what day it is.
 */

/** Which screen is asking. The two want different sentences, and one of them sometimes wants none. */
export type PeriodSurface = 'board' | 'routines';

/** What the banner is about — which decides the wording, never the heading. */
export type PeriodBannerKind = 'away' | 'holiday';

/** A banner to draw. */
export interface PeriodBanner {
    /**
     * The household's own word for the period — «Påske», «Hytta».
     *
     * The heading, verbatim and untranslated. A member reads the word the family uses; «Borte» is a
     * word this app uses about itself.
     */
    readonly name: string;
    /** Which sentence goes under the word. */
    readonly kind: PeriodBannerKind;
}

/**
 * What the household has announced about today, as loosely as it can actually arrive.
 *
 * Every field is optional even though the C# record makes all four required, because the generated
 * query's `defaultValue` is an empty object: before the first answer lands, every one of them is
 * `undefined`. Typing them as required here would be a promise the first render breaks.
 */
export interface PeriodTodayLike {
    /** Whether the household has announced anything about today at all. */
    readonly isInForce?: boolean;
    /** The household's own word for it. */
    readonly name?: string;
    /** Whether every surface asserting what should happen today is empty. */
    readonly emptiesTheDay?: boolean;
    /** Whether steps anchored to the end of the school day are standing down. */
    readonly suppressesAfterSchool?: boolean;
}

/**
 * The banner one screen should draw today, if any.
 *
 * @param period What the household has announced about today.
 * @param surface Which screen is asking.
 * @returns The banner, or nothing when this screen has nothing to explain.
 */
export const bannerFor = (
    period: PeriodTodayLike | undefined,
    surface: PeriodSurface
): PeriodBanner | undefined => {
    if (!period?.isInForce) return undefined;

    // A period with no word cannot say anything, and a blank heading over an empty board is worse
    // than no banner: it looks like the explanation failed to load. The server refuses a nameless
    // period, so this only ever catches a half-arrived payload.
    const name = period.name?.trim();
    if (!name) return undefined;

    // Away empties both surfaces, so both explain themselves.
    if (period.emptiesTheDay) return { name, kind: 'away' };

    // ⚠ And here is the whole point of the module. The board is untouched by anything short of the
    // household leaving, so it says nothing.
    if (surface === 'board') return undefined;

    return period.suppressesAfterSchool ? { name, kind: 'holiday' } : undefined;
};

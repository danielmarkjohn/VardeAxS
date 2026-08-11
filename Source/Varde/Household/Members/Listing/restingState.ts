/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The two decisions the wall tablet's resting screen makes: what the clock reads, and how the
 * screen gives up room as the household grows.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure, and deliberately clockless in the sense every other state module here is: nothing below
 * asks the browser what time it is. `AmbientClock` owns the timer and passes the moment in, which
 * is what makes "what does 00:07 look like" and "when does the next tick fall" specifiable without
 * a DOM, a fake timer or a frozen system clock.
 *
 * ── Why the resting screen needs a layout function at all ────────────────────────────────────────
 *
 * `PageShell variant='kiosk'` does not scroll, and its own documentation says what happens to
 * anything that overflows it: *"silently cut off at the bottom rather than scrolled, which on a wall
 * tablet means the content does not exist."* The picker is the one screen whose height is a function
 * of how many people live in the house, so it is the one screen that can walk off the bottom of a
 * board that cannot scroll — and it would do it by hiding a face, which is the single thing on the
 * screen that must never go missing.
 *
 * So the degradation order is stated here rather than left to `flex-wrap`:
 *
 *   1. **The faces.** Without them there is no way into the app at all.
 *   2. **The clock.** The only element on the screen readable without looking at it.
 *   3. **The date.** Cheap, and the thing a household actually gets wrong.
 *
 * Faces outrank the clock, so a household big enough to need the room takes it from the clock and
 * the date first. Faces only shrink once every smaller thing has already gone — and then they all
 * shrink together, because four large faces and one small one is a statement about a person.
 * A face is never dropped and never shrunk to make room for *information*; that inverts what the
 * screen is for.
 */

import type { AvatarSize } from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import { intlLocale } from 'Locales/dates';
import type { Locale } from 'Strings';

/** One minute, in milliseconds. */
const minuteMs = 60_000;

/** What the resting screen's clock says at a given moment. */
export interface ClockReading {
    /**
     * The time as a kitchen wall reads one: `HH:MM`, zero-padded, always 24-hour.
     *
     * Built by hand rather than through `Intl`, and that is the decision. The hour cycle is a
     * property of the room, not of the language the app happens to be showing — switching the UI to
     * English must not turn the kitchen clock into `9:47 PM` for a household that has never written
     * a time that way. Digits and a colon also mean the string is identical under every ICU build,
     * so what the specs pin is what the tablet paints.
     */
    readonly time: string;
    /**
     * The day written out for the language on screen: `tirsdag 11. august`.
     *
     * The date is the one part that does follow the language toggle, because unlike the hour it is
     * words, and words are what the toggle is for.
     */
    readonly date: string;
    /** The same day as `YYYY-MM-DD`, for anything that wants the machine form. */
    readonly machineDate: string;
}

/** Which type token the time is set in. */
export type ClockScale =
    /** `--text-home-hero`, 90 px at the kiosk root. The size that reads in peripheral vision. */
    | 'hero'
    /** `--text-home-display-l`, 75 px. Still legible across the room, and 15 px cheaper. */
    | 'display-l';

/** How the resting screen arranges itself for this surface and this household. */
export interface RestingLayout {
    /** Draw the clock. Only the wall tablet gets one. */
    readonly showsClock: boolean;
    /** Draw the date under the time. First thing to go when the room runs out. */
    readonly showsDate: boolean;
    /** Draw the "tap your own face" line. Only where somebody is close enough to read it. */
    readonly showsHint: boolean;
    /** Type scale for the time. Meaningless when {@link showsClock} is false. */
    readonly clock: ClockScale;
    /** Size step for every member's face. The same for all of them, always. */
    readonly face: AvatarSize;
}

const pad = (value: number): string => value.toString().padStart(2, '0');

/**
 * Reads the clock at a given moment, in a given language.
 *
 * @param now The moment to read. Passed in rather than taken, so this stays pure.
 * @param locale The language being rendered — it reaches the date and never the time.
 * @returns What the resting screen should say.
 */
export const readClock = (now: Date, locale: Locale): ClockReading => ({
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    date: new Intl.DateTimeFormat(intlLocale(locale), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    }).format(now),
    machineDate: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
});

/**
 * How long until the displayed time changes.
 *
 * The clock is scheduled to the next minute boundary rather than ticking on an interval: 1,440
 * renders a day instead of 86,400, and the one that crosses midnight re-derives the date for free.
 * Exactly on the boundary the answer is a whole minute, never zero — a zero would put the page into
 * a timer loop at the top of every minute.
 *
 * @param now The moment the tick is being scheduled from.
 * @returns Milliseconds to wait, in `(0, 60000]`.
 */
export const msUntilNextMinute = (now: Date): number =>
    minuteMs - (now.getSeconds() * 1000 + now.getMilliseconds());

/**
 * How many faces fit across the kiosk's content box at each size step.
 *
 * The content box is 1180 px — 1280 CSS px of panel less two 50 px kiosk gutters — and a tile is
 * **exactly** as wide as its avatar plus its padding, so this arithmetic is a property of the code
 * rather than a hope about how long somebody's name is. A long name wraps to a second line inside
 * a tile whose width never moves. `MemberPicker` owns the matching widths and gaps; changing one
 * without the other is how a fifth face ends up on a row nobody budgeted for.
 *
 *   picker  11.5 rem tile + 1.5 rem gap  →  230 px + 30 px  →  4 across
 *   xl       9   rem tile + 1.25 rem gap →  180 px + 25 px  →  5 across
 *   lg       7   rem tile + 1   rem gap  →  140 px + 20 px  →  7 across
 *   md       7   rem tile + 1   rem gap  →  140 px + 20 px  →  7 across
 *
 * The first three steps each keep the faces on **one** row, and their thresholds are the count at
 * which the step above runs out of it. One row is worth protecting for its own sake: the thing a
 * screen that cannot scroll cuts off is always the bottom row of people.
 *
 * ⚠ **`md` is not there for width — it is the same seven across as `lg`, and the same tile.** Below
 * `xl` a tile is as wide as the *name* rather than as the picture, so shrinking the picture buys no
 * columns at all. What it buys is height, and height is what a second row needs: `md` is a third
 * shorter than `lg`, which is the only reason eight or more people fit on this screen.
 * `MemberPicker` carries the browser measurement that settled it.
 */
const facesPerRow = { picker: 4, xl: 5, lg: 7 } as const;

/**
 * Decides the resting screen's arrangement.
 *
 * **Only the wall tablet gets the ambient treatment.** A phone already carries a clock two
 * centimetres above the page and is held at arm's length, where the hint line is perfectly legible
 * and the clock would be furniture in a room that is not there. The whole clipping problem is a
 * kiosk problem too — every other variant scrolls — so the degradation table below is scoped to the
 * surface it protects.
 *
 * @param surface Which device this is, as the household declared it.
 * @param memberCount How many people the picker has to draw.
 * @returns What to draw and how big.
 */
export const restingLayoutFor = (surface: SurfaceMode, memberCount: number): RestingLayout => {
    // Held in a hand: no clock, and the hint is worth its line because the reader is 40 cm away.
    if (surface !== 'kiosk') {
        return {
            showsClock: false,
            showsDate: false,
            showsHint: true,
            clock: 'hero',
            face: 'picker',
        };
    }

    // On the wall the hint is set at 20 px, which is roughly five arcminutes at two metres — under
    // the acuity limit for anybody who is not already standing at the tablet, and redundant for
    // anybody who is, because the faces are the only tappable thing on the screen.
    const wall = { showsClock: true, showsHint: false } as const;

    if (memberCount <= facesPerRow.picker) {
        return { ...wall, showsDate: true, clock: 'hero', face: 'picker' };
    }

    if (memberCount <= facesPerRow.xl) {
        return { ...wall, showsDate: true, clock: 'hero', face: 'xl' };
    }

    if (memberCount <= facesPerRow.lg) {
        return { ...wall, showsDate: true, clock: 'hero', face: 'lg' };
    }

    // Eight or more. Everything cheaper than a face has now been spent: the date goes first, and the
    // clock steps down with it — 75 px is still around sixteen arcminutes at two metres, inside the
    // range a glance takes in. Only then do the faces shrink, all together, to the smallest step
    // that still carries a picture, an identity colour and a name at the child-surface floor.
    return { ...wall, showsDate: false, clock: 'display-l', face: 'md' };
};

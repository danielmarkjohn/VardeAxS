import { describe, expect, it } from 'vitest';

import {
    defaultEventOrigin,
    eventDetailPathTo,
    eventOrigins,
    houseOriginParam,
    houseReturnFrom,
    housePathTo,
    housePaths,
    readHouseOrigin,
    type HouseOrigin,
} from '../houseShellState';

/*
 * ── What these specs are for ─────────────────────────────────────────────────────────────────────
 *
 * ⚠ Back from a calendar entry answered ONE destination for everybody — the week grid — and three
 * screens open an entry. So two thirds of the taps landed somebody on a screen they had never been
 * on: a child who taps an entry on today's agenda was moved to the week grid, and on a wall tablet
 * there is no address bar and no browser chrome to reason her way out with.
 *
 * ⚠ **No gate in this repository can see the defect these pin.** `yarn compile`, `lint`, `test` and
 * `build` were all green while it was live, exactly as they were for the two relative-route defects
 * this shell has already produced — the paths are right, the routes are right, and the wrongness is
 * entirely in which screen a person is standing on afterwards. What a pure spec CAN do is state the
 * destination in words per origin, so an edit that collapses them back to one has to delete an
 * assertion that says so.
 *
 * The origin is carried and never inferred. Inferring it from the entry's date is the alternative
 * that reads well and cannot work: an entry that is today is on the agenda AND the week, and one
 * three weeks out is on the long view AND the week, so no rule over the entry's own data separates
 * the three. `and_the_date_cannot_stand_in_for_it` below is that argument as an assertion.
 */

describe('when leaving an entry for the screen it was opened from', () => {
    it('should return to today when it was opened from today', () => {
        expect(houseReturnFrom('event-detail', 'today')).toBe('/house/today');
    });

    it('should return to the long view when it was opened from the long view', () => {
        expect(houseReturnFrom('event-detail', 'upcoming')).toBe('/house/upcoming');
    });

    it('should return to the calendar when it was opened from the calendar', () => {
        expect(houseReturnFrom('event-detail', 'calendar')).toBe('/house/calendar');
    });

    it('should give the three origins three different answers', () => {
        // THE defect, in one line: one destination for three origins. If this ever collapses to a
        // set of one again, two thirds of the taps are landing somewhere nobody asked for.
        const destinations = eventOrigins.map(origin => houseReturnFrom('event-detail', origin));
        expect(new Set(destinations).size).toBe(eventOrigins.length);
    });

    it('should still answer the calendar when nothing said where it came from', () => {
        // A shared link, a bookmark, and every caller not yet taught to pass one. The fallback is
        // exactly the old behaviour, so an absent origin cannot be worse than before.
        expect(houseReturnFrom('event-detail')).toBe(housePathTo(defaultEventOrigin));
        expect(houseReturnFrom('event-detail')).toBe('/house/calendar');
    });

    it('should leave a list going back to the lists, origin or none', () => {
        // Only one screen opens a list, so nothing passes an origin here — but the answer must not
        // move, because the list's back control is the defect this function was written for.
        expect(houseReturnFrom('list-detail')).toBe(housePathTo(housePaths.lists));
    });

    it('should answer with a path from the root of the application, never a bare segment', () => {
        for (const origin of eventOrigins) {
            expect(houseReturnFrom('event-detail', origin).startsWith('/')).toBe(true);
        }
    });

    it('should agree with the pill that draws the same screen', () => {
        // Back and the pill must land in the same place, or they are two screens wearing one word.
        expect(houseReturnFrom('event-detail', 'today')).toBe(housePathTo(housePaths.today));
        expect(houseReturnFrom('event-detail', 'upcoming')).toBe(housePathTo(housePaths.upcoming));
    });
});

describe('when addressing an entry from the screen it is being opened on', () => {
    const entry = '95c9470b-1d89-45a6-b3bb-dc9df6984877';

    it('should carry the origin in the path it navigates to', () => {
        expect(eventDetailPathTo(entry, 'today')).toBe(
            `/house/calendar/${entry}?${houseOriginParam}=today`
        );
    });

    it('should address the same entry whichever screen opened it', () => {
        for (const origin of eventOrigins) {
            expect(eventDetailPathTo(entry, origin).startsWith(`/house/calendar/${entry}`)).toBe(
                true
            );
        }
    });

    it('should leave the path alone when no origin is given', () => {
        expect(eventDetailPathTo(entry)).toBe(`/house/calendar/${entry}`);
    });

    it('should round-trip: what a screen writes is what the entry reads back', () => {
        // The two halves are separate functions and this is the only thing holding them together.
        // A renamed parameter on one side and not the other is silent — the origin simply stops
        // arriving, and back quietly reverts to the week grid for everybody.
        for (const origin of eventOrigins) {
            const search = eventDetailPathTo(entry, origin).split('?')[1];
            expect(readHouseOrigin(search)).toBe(origin);
        }
    });
});

describe('when reading an origin off a location', () => {
    it('should read one this shell issues', () => {
        expect(readHouseOrigin('?from=today')).toBe('today');
        expect(readHouseOrigin('from=upcoming')).toBe('upcoming');
    });

    it('should discard an origin no screen issues, rather than sending back to it', () => {
        // A hand-typed or stale URL. `meals` and `lists` are real household screens, which is what
        // makes accepting any HouseScreen the wrong shape: back from an entry would land on the
        // meal week, which is a real page and a nonsensical answer.
        expect(readHouseOrigin('?from=meals')).toBeUndefined();
        expect(readHouseOrigin('?from=lists')).toBeUndefined();
        expect(readHouseOrigin('?from=/house/today')).toBeUndefined();
    });

    it('should answer nothing when there is no origin in there at all', () => {
        expect(readHouseOrigin(undefined)).toBeUndefined();
        expect(readHouseOrigin('')).toBeUndefined();
        expect(readHouseOrigin('?day=2026-03-20')).toBeUndefined();
    });

    it('should ignore an empty origin rather than treating it as a screen', () => {
        expect(readHouseOrigin('?from=')).toBeUndefined();
    });

    it('should find the origin beside other parameters', () => {
        expect(readHouseOrigin('?day=2026-03-20&from=upcoming')).toBe('upcoming');
    });
});

describe('when deciding which screens may be an origin', () => {
    it('should name only screens the household shell actually draws', () => {
        // Every origin has to be a HouseScreen, or `housePathTo` cannot form a path for it and back
        // would navigate to something no route matches.
        const screens: readonly string[] = Object.values(housePaths);
        for (const origin of eventOrigins) {
            expect(screens).toContain(origin);
        }
    });

    it('should include the screen an entry falls back to', () => {
        expect(eventOrigins).toContain(defaultEventOrigin);
    });

    it('should be the three screens that open an entry, and no more', () => {
        // ⚠ A closed set on purpose. A fourth screen that starts opening entries has to be added
        // here, and this assertion is the thing that makes forgetting it loud rather than silent —
        // the new screen's entries would otherwise send people to the week grid, which is the
        // defect this whole file exists to close, reappearing one screen at a time.
        expect([...eventOrigins]).toEqual<HouseOrigin[]>(['today', 'calendar', 'upcoming']);
    });
});

describe('when asking whether the date could have stood in for the origin', () => {
    /*
     * Not a test of any function — a test of the reasoning, kept executable so it cannot rot.
     *
     * Inferring the origin from the entry's date is the alternative the ruling rules out, and the
     * reason is that the mapping does not exist: each of these entries is visible on two of the
     * three screens, so a rule reading the date has to guess, and a guess sends a person back to a
     * screen they were never on.
     */
    const screensShowing = (daysAway: number): readonly HouseOrigin[] =>
        daysAway === 0 ? ['today', 'calendar'] : daysAway < 7 ? ['calendar', 'upcoming'] : ['upcoming'];

    it('should show that an entry today is reachable from more than one screen', () => {
        expect(screensShowing(0).length).toBeGreaterThan(1);
    });

    it('should show that an entry later this week is reachable from more than one screen', () => {
        expect(screensShowing(3).length).toBeGreaterThan(1);
    });

    it('should therefore have no date that names exactly one origin for the near cases', () => {
        expect(screensShowing(0)).not.toEqual(screensShowing(3));
        expect(screensShowing(0).length).not.toBe(1);
        expect(screensShowing(3).length).not.toBe(1);
    });
});

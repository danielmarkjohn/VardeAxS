import { describe, expect, it } from 'vitest';

import {
    eventDetailPathTo,
    eventDetailRoute,
    houseReturnFrom,
    houseRoot,
    housePathTo,
    housePaths,
    listDetailPathTo,
    listDetailRoute,
} from '../houseShellState';

/*
 * ── What these specs are for ─────────────────────────────────────────────────────────────────────
 *
 * Three of the household shell's routes are a screen inside a screen — one list, one calendar entry,
 * and the notification settings under the inbox. Two of the three carry a *back* control, and both
 * of them used to be written relatively.
 *
 * ⚠ `navigate('..')` climbs the ROUTE hierarchy, not the URL. This shell is mounted as
 * `<Route path='/house/*'>`, so the route above `lists/:listId` is that splat route, whose path is
 * `/house` — and `/house/lists` is a SIBLING in the same descendant table rather than a parent of
 * it. Back from a list therefore landed on `/house`, which the index route redirects to the landing
 * screen: measured in a browser, `/house/today`.
 *
 * These specs cannot see a router, which is the honest limit of what a pure module can be asked. No
 * spec in this repository can catch the defect itself — the paths were right, the routes were right
 * and every gate was green while back went to the wrong screen. What they CAN do is pin the answers,
 * so a later edit that reintroduces a bare segment or a `'..'` has to delete an assertion that says
 * in words what the destination is. That is the same job the specs beside them do for the door.
 */

describe('when leaving a screen inside a screen', () => {
    it('should send a list back to all the lists rather than to the shell root', () => {
        // THE defect, in one line. `navigate('..')` produced `/house`, and `/house` is the index
        // route — so the person who asked for the lists got the agenda.
        expect(houseReturnFrom('list-detail')).toBe('/house/lists');
    });

    it('should send a calendar entry back to the calendar', () => {
        expect(houseReturnFrom('event-detail')).toBe('/house/calendar');
    });

    it('should never answer with the shell root, which is what the relative form resolved to', () => {
        const destinations = [houseReturnFrom('list-detail'), houseReturnFrom('event-detail')];
        expect(destinations).not.toContain(houseRoot);
    });

    it('should answer with a path from the root of the application, never a bare segment', () => {
        // A destination without a leading slash is the whole defect class: React Router resolves it
        // against the current location, so it is correct from the page the author had in mind and
        // wrong from every other one.
        expect(houseReturnFrom('list-detail').startsWith('/')).toBe(true);
        expect(houseReturnFrom('event-detail').startsWith('/')).toBe(true);
    });

    it('should agree with the pill that draws the same screen', () => {
        // The pill and the back control must land in the same place, or "back" and "Lists" are two
        // different screens wearing one word.
        expect(houseReturnFrom('list-detail')).toBe(housePathTo(housePaths.lists));
        expect(houseReturnFrom('event-detail')).toBe(housePathTo(housePaths.calendar));
    });
});

describe('when addressing one list or one calendar entry', () => {
    it('should build a list path from the root of the application', () => {
        expect(listDetailPathTo('d04a55d0-a0e1-4256-83f7-6664ea2a1bed')).toBe(
            '/house/lists/d04a55d0-a0e1-4256-83f7-6664ea2a1bed'
        );
    });

    it('should build an event path from the root of the application', () => {
        expect(eventDetailPathTo('95c9470b-1d89-45a6-b3bb-dc9df6984877')).toBe(
            '/house/calendar/95c9470b-1d89-45a6-b3bb-dc9df6984877'
        );
    });

    it('should declare each route relative to the shell mount path', () => {
        // The route table wants the segment relative and every navigation wants it absolute. Both
        // forms are derived from one string here, because writing `'lists/:listId'` out twice is how
        // the two silently stop agreeing.
        expect(listDetailRoute).toBe('lists/:listId');
        expect(eventDetailRoute).toBe('calendar/:eventId');
    });

    it('should have each absolute path start with the route it declares', () => {
        expect(listDetailPathTo('x')).toBe(`${houseRoot}/${listDetailRoute.replace(':listId', 'x')}`);
        expect(eventDetailPathTo('x')).toBe(
            `${houseRoot}/${eventDetailRoute.replace(':eventId', 'x')}`
        );
    });
});

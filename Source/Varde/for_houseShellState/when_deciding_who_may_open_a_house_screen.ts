import { describe, expect, it } from 'vitest';

import { MemberRole } from '../Household/MemberRole';
import {
    houseNavItemsFor,
    housePaths,
    houseShellVariantFor,
    landingHouseScreenFor,
    resolveHouseAccess,
} from '../houseShellState';
import type { ShellMember } from '../appShellState';

const memberWith = (role: MemberRole): ShellMember => ({ role });

const child = memberWith(MemberRole.child);
const parent = memberWith(MemberRole.parent);
const administrator = memberWith(MemberRole.administrator);

describe('when deciding who may open a house screen', () => {
    it('should refuse with signed-out when nobody is signed in', () => {
        expect(resolveHouseAccess(undefined)).toEqual('signed-out');
        expect(resolveHouseAccess(null)).toEqual('signed-out');
    });

    it('should let a child in', () => {
        // The whole reason this shell exists, and the assertion that goes red if somebody
        // "deduplicates" it back into `resolveAccess`, whose answer for a child is 'not-allowed'.
        // A ten-year-old writing down her own football training is the shared calendar working.
        expect(resolveHouseAccess(child)).toEqual('allowed');
    });

    it('should let a member whose role never got set in', () => {
        // The one place this deliberately parts company with the parent shell. `none` is an unset
        // enum rather than a role, and the question here is only whether somebody is signed in.
        expect(resolveHouseAccess(memberWith(MemberRole.none))).toEqual('allowed');
    });

    it('should let a parent in', () => {
        expect(resolveHouseAccess(parent)).toEqual('allowed');
    });

    it('should let an administrator in', () => {
        expect(resolveHouseAccess(administrator)).toEqual('allowed');
    });

    it('should still refuse a child a screen that asks for a parent', () => {
        // Nothing in this shell asks for one today. The branch is kept honest so that adding such a
        // screen is a decision somebody makes on purpose rather than one that silently does nothing.
        expect(resolveHouseAccess(child, 'parent')).toEqual('not-allowed');
        expect(resolveHouseAccess(parent, 'parent')).toEqual('allowed');
        expect(resolveHouseAccess(administrator, 'parent')).toEqual('allowed');
    });

    it('should refuse a signed-out visitor a screen that asks for a parent', () => {
        expect(resolveHouseAccess(undefined, 'parent')).toEqual('signed-out');
    });
});

describe('when building the house navigation', () => {
    it('should draw nothing when signed out', () => {
        expect(houseNavItemsFor(undefined)).toEqual([]);
    });

    it('should draw every pill for a child', () => {
        // The order is the assertion, not just the set, and this is the one shape that can pin an
        // order — so it also pins the count, and adding a ninth screen turns it red for a harmless
        // reason. That is the trade: an order is a list or it is nothing. The rule the list encodes
        // is asserted as a property below, where it survives a screen being added.
        //
        // It has now happened once, exactly as predicted: `tasks` is the ninth, added because
        // `Planning/Tasks/Add`, `Complete` and `Reopen` are open to a child and `/parent/tasks` was
        // the only screen offering them.
        expect(houseNavItemsFor(child).map((item) => item.path)).toEqual([
            housePaths.today,
            housePaths.routines,
            housePaths.meals,
            housePaths.calendar,
            housePaths.lists,
            housePaths.tasks,
            housePaths.inbox,
            housePaths.upcoming,
            housePaths.usually,
        ]);
    });

    it('should put the two long views behind every screen the house opens daily', () => {
        // Eight labelled pills wrap on both surfaces, so the first line is the only one a glance
        // reaches and what lands on it is a decision. `upcoming` and `usually` answer questions
        // nobody asks daily; they used to sit second and fifth, directly after the screen each is
        // the long view of, which cost Routines — the one screen a seven-year-old opens by herself
        // every morning — its place on that line.
        //
        // A property rather than a second literal list, so it keeps holding when a seventh daily
        // screen arrives.
        const paths = houseNavItemsFor(child).map((item) => item.path);

        expect(paths.slice(-2)).toEqual([housePaths.upcoming, housePaths.usually]);
    });

    it('should put the child screens on the first line', () => {
        // The two screens she opens without an adult, in the two positions the row cannot wrap away
        // from. Today is fixed first by decision D13; Routines is second by this one.
        expect(
            houseNavItemsFor(child)
                .slice(0, 2)
                .map((item) => item.path),
        ).toEqual([housePaths.today, housePaths.routines]);
    });

    it('should draw a parent exactly what it draws a child', () => {
        // Not an accident of the data — it is the shell's whole claim. If these two ever diverge,
        // the household screens have started being administration.
        expect(houseNavItemsFor(parent)).toEqual(houseNavItemsFor(child));
        expect(houseNavItemsFor(administrator)).toEqual(houseNavItemsFor(child));
    });

    it('should ask nothing more than a signed-in member of any pill', () => {
        // Decision D13 forbids an `'administrator'` requirement in this shell outright: household
        // setup stays on `/parent/household`, where its refusal already reads correctly.
        //
        // Written as "every entry" rather than as a list of one string per pill on purpose. The
        // list form asserts the pill COUNT as a side effect, so it goes red for the harmless reason
        // (a screen was added) and stops being read for the reason it exists (a screen started
        // refusing a child). A pill added with the wrong requirement fails this either way.
        const requirements = houseNavItemsFor(child).map((item) => item.requires);

        expect(requirements.length).toBeGreaterThan(0);
        expect(requirements.every((requires) => requires === 'member')).toBe(true);
    });

    it('should keep every house screen reachable by a child', () => {
        // The set of pills a child sees IS the set of house screens. If a screen is ever added that
        // a child cannot open, this goes red — and per D13 that is a product decision needing an
        // answer, not a routing detail.
        expect(
            houseNavItemsFor(child)
                .map((item) => item.path)
                .sort(),
        ).toEqual(Object.values(housePaths).sort());
    });

    it('should put today first for everyone who can see it', () => {
        // It is the one screen that answers all three of the household's standing questions at once.
        expect(houseNavItemsFor(child)[0].path).toEqual(housePaths.today);
        expect(houseNavItemsFor(parent)[0].path).toEqual(housePaths.today);
    });
});

describe('when choosing how wide to draw a household screen', () => {
    it('should never give the wall tablet the phone column', () => {
        // The defect this whole function exists to make impossible to reintroduce. `phone` caps its
        // column at 38rem, and `html[data-surface='kiosk']` moves the root font to 20px — so on the
        // wall tablet that cap is 760 CSS px however large the display is, with 25% larger type
        // inside it. Measured at 1920x1080: the week grids broke identically to a 1280x800 tablet.
        expect(houseShellVariantFor('kiosk')).not.toEqual('phone');
    });

    it('should give the wall tablet a layout that scrolls', () => {
        // Not the `kiosk` variant either, tempting as the matching name is: that one is
        // `overflow-hidden` because the always-on board must never scroll. A week grid, a list of
        // routine steps and a shopping list are all longer than one screen, and clipping at the
        // bottom is not an improvement on clipping at the right. `wall` is that variant with the
        // board's two behaviours removed.
        expect(houseShellVariantFor('kiosk')).toEqual('wall');
    });

    it('should never hand a shell the board layout', () => {
        // `kiosk` fills the viewport and refuses to scroll. Every screen in this shell can be
        // longer than one, so it would be cut off at the bottom with no way to reach the rest —
        // which on a wall tablet is indistinguishable from the content not existing.
        const everySurface = ['phone', 'kiosk', 'desktop'] as const;

        expect(everySurface.map(houseShellVariantFor)).not.toContain('kiosk');
    });

    it('should still give a phone the phone column', () => {
        expect(houseShellVariantFor('phone')).toEqual('phone');
    });

    it('should leave a real desktop alone', () => {
        expect(houseShellVariantFor('desktop')).toEqual('desktop');
    });
});

describe('when choosing where the house shell lands with no screen named', () => {
    it('should land on today for a child', () => {
        expect(landingHouseScreenFor(child)).toEqual(housePaths.today);
    });

    it('should land on today for a parent', () => {
        expect(landingHouseScreenFor(parent)).toEqual(housePaths.today);
    });

    it('should land nowhere when signed out', () => {
        expect(landingHouseScreenFor(undefined)).toBeUndefined();
    });
});

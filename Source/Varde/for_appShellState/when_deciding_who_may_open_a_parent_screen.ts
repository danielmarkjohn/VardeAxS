import { describe, expect, it } from 'vitest';

import { MemberRole } from '../Household/MemberRole';
import {
    landingScreenFor,
    navItemsFor,
    parentHelpingRoute,
    parentPathTo,
    parentPathToHelping,
    parentPaths,
    parentShellVariantFor,
    resolveAccess,
    type ShellMember,
} from '../appShellState';

const memberWith = (role: MemberRole): ShellMember => ({ role });

const child = memberWith(MemberRole.child);
const parent = memberWith(MemberRole.parent);
const administrator = memberWith(MemberRole.administrator);

describe('when deciding who may open a parent screen', () => {
    it('should refuse with signed-out when nobody is signed in', () => {
        expect(resolveAccess(undefined)).toEqual('signed-out');
        expect(resolveAccess(null)).toEqual('signed-out');
    });

    it('should refuse a child', () => {
        expect(resolveAccess(child)).toEqual('not-allowed');
    });

    it('should refuse a member whose role never got set', () => {
        // A role of `none` is what an unset enum deserializes to, and it must not fall through to
        // the parent branch simply because it is not `child`.
        expect(resolveAccess(memberWith(MemberRole.none))).toEqual('not-allowed');
    });

    it('should let a parent in', () => {
        expect(resolveAccess(parent)).toEqual('allowed');
    });

    it('should let an administrator in', () => {
        expect(resolveAccess(administrator)).toEqual('allowed');
    });

    it('should distinguish a parent asking for an administrator screen from a child asking', () => {
        // The two refusals read very differently to the person holding the phone: one says "ask a
        // parent", the other says "ask the administrator". Collapsing them tells a parent they are
        // a child.
        expect(resolveAccess(parent, 'administrator')).toEqual('administrator-only');
        expect(resolveAccess(child, 'administrator')).toEqual('not-allowed');
    });

    it('should let an administrator into an administrator screen', () => {
        expect(resolveAccess(administrator, 'administrator')).toEqual('allowed');
    });
});

describe('when building the parent navigation', () => {
    it('should draw nothing for a child', () => {
        expect(navItemsFor(child)).toEqual([]);
    });

    it('should draw nothing when signed out', () => {
        expect(navItemsFor(undefined)).toEqual([]);
    });

    it('should hide the household screen from a parent who is not the administrator', () => {
        // An entry that exists only to reject whoever taps it is worse than one never drawn.
        expect(navItemsFor(parent).map((item) => item.path)).not.toContain(
            parentPaths.household,
        );
    });

    it('should show the household screen to the administrator', () => {
        expect(navItemsFor(administrator).map((item) => item.path)).toContain(
            parentPaths.household,
        );
    });

    it('should let a parent who is not the administrator declare a period', () => {
        // ⚠ The regression guard for a route that was narrower than its own commands.
        // `Periods/Declare` and `Withdraw` are `[Roles(Parent, Administrator)]` — `Declare.cs`:
        // "announcing one is an adult act" — and the only screen offering them was
        // `/parent/household`, which asks for `administrator`. In the seeded household that is
        // Mamma; Pappa is a Parent, so he could not say the house was away and could not take it
        // back, while the server would have accepted both from him.
        //
        // Asserted about the PARENT specifically, because the administrator could always reach the
        // panel and a spec written about her would have passed throughout the defect.
        expect(navItemsFor(parent).map((item) => item.path)).toContain(
            parentPaths.periods,
        );
        expect(resolveAccess(parent, 'parent')).toEqual('allowed');
    });

    it('should keep the periods screen out of the administrator-only set', () => {
        // The failure mode this closes is re-adding it: an `'administrator'` requirement here puts
        // the two commands straight back behind a door one rank too narrow.
        const periods = navItemsFor(administrator).find(
            (item) => item.path === parentPaths.periods,
        );

        expect(periods?.requires).toEqual('parent');
    });

    it('should put the home first for everyone who can see it', () => {
        // The one screen that answers "what needs me" without the parent choosing a pill first.
        expect(navItemsFor(parent)[0].path).toEqual(parentPaths.home);
        expect(navItemsFor(administrator)[0].path).toEqual(parentPaths.home);
    });

    it('should keep the payout queue ahead of everything except the home', () => {
        // It is the only screen with a deadline attached — UX.md §3.6 — and the home leads with what
        // is owed precisely so this order still holds one level up.
        expect(navItemsFor(parent)[1].path).toEqual(parentPaths.payouts);
        expect(navItemsFor(administrator)[1].path).toEqual(parentPaths.payouts);
    });
});

describe('when pointing a pill at a parent screen', () => {
    it('should give a path from the root of the application', () => {
        // ⚠ Absolute, always. A relative `to` inside the shell's descendant routes resolves against
        // the CURRENT LOCATION, so standing on the home every pill pointed at
        // `/parent/home/<screen>`, nothing matched, and the catch-all redirected to itself until the
        // router gave up — navigation and a blank page under it. No spec could see it; a browser
        // could. This is the guard that stops it coming back.
        expect(parentPathTo(parentPaths.payouts)).toEqual('/parent/payouts');
    });

    it('should point every screen somewhere absolute', () => {
        const everyScreen = Object.values(parentPaths).map(parentPathTo);

        expect(everyScreen.every((path) => path.startsWith('/parent/'))).toBe(true);
        expect(new Set(everyScreen).size).toEqual(everyScreen.length);
    });
});

describe('when opening somebody’s board to help with it', () => {
    const emily = '11111111-2222-3333-4444-555555555555';

    it('should point at a path from the root of the application', () => {
        // ⚠ Absolute, and this one is navigated to from `/parent/family` — so a relative target
        // would resolve to `/parent/family/helping/<id>`, which no route matches, and fall through
        // to the shell's catch-all. The same defect that walked the URL into hundreds of segments.
        expect(parentPathToHelping(emily)).toEqual(`/parent/helping/${emily}`);
    });

    it('should agree with the pattern the route is mounted at', () => {
        // The two are derived from one segment, and this is what says so. A screen mounted at a
        // pattern nothing links to is reachable by nobody, which is the whole class of defect this
        // screen exists to close — so it must not be reintroduced by the screen that closes it.
        expect(parentHelpingRoute).toEqual('helping/:memberId');
        expect(parentPathToHelping(emily)).toEqual(
            `/parent/${parentHelpingRoute.replace(':memberId', emily)}`,
        );
    });

    it('should stay out of the navigation for everybody', () => {
        // ⚠ It names a person, so it is never a pill. A pill would need a member chosen before the
        // tap, and a "children" entry in the parent navigation is the landing screen D18 refuses —
        // the way in is tapping her on the family screen, and there is deliberately no other.
        for (const member of [parent, administrator]) {
            expect(navItemsFor(member).map((item) => String(item.path))).not.toContain(
                parentHelpingRoute,
            );
        }
    });

    it('should never become the screen the shell lands on', () => {
        // `landingScreenFor` reads the first navigation entry, so this holds by construction — and
        // it is asserted because the thing it forbids is a household opening the app onto a child.
        expect(landingScreenFor(parent)).toEqual(parentPaths.home);
    });
});

describe('when choosing how wide to draw a parent screen', () => {
    it('should never give the wall tablet the phone column', () => {
        // An admin table in a 760 px column is what lost the right-hand columns off the edge of
        // /parent/chores, /parent/rewards and /parent/kitchen. `phone` caps at 38rem, and the kiosk
        // surface rescales rem — so the cap does not grow with the display.
        expect(parentShellVariantFor('kiosk')).not.toEqual('phone');
    });

    it('should give the wall tablet a layout that scrolls', () => {
        expect(parentShellVariantFor('kiosk')).toEqual('wall');
    });

    it('should never hand a shell the board layout', () => {
        // `kiosk` is `overflow-hidden` — an admin table clipped at the bottom with no scroll.
        const everySurface = ['phone', 'kiosk', 'desktop'] as const;

        expect(everySurface.map(parentShellVariantFor)).not.toContain('kiosk');
    });

    it('should still give a phone the phone column', () => {
        // The parent's loop must never require the desktop — UX.md 2.2.
        expect(parentShellVariantFor('phone')).toEqual('phone');
    });

    it('should leave a real desktop alone', () => {
        expect(parentShellVariantFor('desktop')).toEqual('desktop');
    });
});

describe('when choosing where the shell lands with no screen named', () => {
    it('should land on the home for a parent', () => {
        // ⚠ This is the whole reachability guarantee for the parent home. Nothing else in the app
        // asserts that a parent opening `/parent` arrives anywhere in particular, and a screen a
        // person cannot reach is documentation — see the note on decisions that never landed in
        // `general.md`.
        expect(landingScreenFor(parent)).toEqual(parentPaths.home);
    });

    it('should land on the home for the administrator too', () => {
        expect(landingScreenFor(administrator)).toEqual(parentPaths.home);
    });

    it('should land nowhere for a child', () => {
        expect(landingScreenFor(child)).toBeUndefined();
    });
});

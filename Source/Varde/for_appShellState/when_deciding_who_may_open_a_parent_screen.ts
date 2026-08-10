import { describe, expect, it } from 'vitest';

import { MemberRole } from '../Household/MemberId';
import {
    landingScreenFor,
    navItemsFor,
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
        expect(navItemsFor(parent).map(item => item.path)).not.toContain(parentPaths.household);
    });

    it('should show the household screen to the administrator', () => {
        expect(navItemsFor(administrator).map(item => item.path)).toContain(parentPaths.household);
    });

    it('should put the payout queue first for everyone who can see it', () => {
        // It is the only parent screen with a deadline attached — see UX.md §3.6.
        expect(navItemsFor(parent)[0].path).toEqual(parentPaths.payouts);
        expect(navItemsFor(administrator)[0].path).toEqual(parentPaths.payouts);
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
    it('should land on the payout queue for a parent', () => {
        expect(landingScreenFor(parent)).toEqual(parentPaths.payouts);
    });

    it('should land nowhere for a child', () => {
        expect(landingScreenFor(child)).toBeUndefined();
    });
});

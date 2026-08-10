import { describe, expect, it } from 'vitest';

import { MemberRole } from '../Household/MemberId';
import {
    houseNavItemsFor,
    housePaths,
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

    it('should draw all six pills for a child', () => {
        expect(houseNavItemsFor(child).map(item => item.path)).toEqual([
            housePaths.today,
            housePaths.calendar,
            housePaths.meals,
            housePaths.lists,
            housePaths.routines,
            housePaths.inbox,
        ]);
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
        expect(houseNavItemsFor(child).map(item => item.requires)).toEqual([
            'member',
            'member',
            'member',
            'member',
            'member',
            'member',
        ]);
    });

    it('should put today first for everyone who can see it', () => {
        // It is the one screen that answers all three of the household's standing questions at once.
        expect(houseNavItemsFor(child)[0].path).toEqual(housePaths.today);
        expect(houseNavItemsFor(parent)[0].path).toEqual(housePaths.today);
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

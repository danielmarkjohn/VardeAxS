import { describe, expect, it } from 'vitest';

import { MemberRole } from '../Household/MemberRole';
import {
    boardPath,
    houseEntranceFor,
    houseExitFor,
    houseRoot,
    housePathTo,
    housePaths,
    inboxSettingsPath,
    inboxSettingsRoute,
} from '../houseShellState';
import type { ShellMember } from '../appShellState';

const memberWith = (role: MemberRole): ShellMember => ({ role });

const child = memberWith(MemberRole.child);
const parent = memberWith(MemberRole.parent);
const administrator = memberWith(MemberRole.administrator);

/*
 * ── What these specs are for ─────────────────────────────────────────────────────────────────────
 *
 * The household shell was reachable by nobody for as long as it existed, and every gate in this
 * repository was green throughout. The build compiled it, `dotnet test` proved its commands worked,
 * `smoke.sh` proved its routes answered over HTTP and `browser-check.mjs` proved React mounted —
 * and none of the four asserts that a person holding a tablet has anywhere to tap. The specs below
 * are the smallest thing that does: they go red if the door is removed, and they went red the whole
 * time it was missing.
 *
 * They are deliberately in the state module rather than in a rendered component. Whether a child is
 * offered the household is a rule, not markup, and a spec that mounts a shell to find out is a spec
 * that also has to mount a router, an identity context and an Arc client to answer a question about
 * one role.
 */

describe('when finding the way into the household', () => {
    it('should offer a child the way in', () => {
        // THE defect. Nine screens and roughly twenty commands sat behind this shell, every one of
        // them served to a `Child` by the server, and no control anywhere in the application
        // navigated her to any of them. Delete `houseEntranceFor` from `AppShell`'s surfaces and
        // this is the assertion that notices.
        expect(houseEntranceFor(child)).toBeDefined();
    });

    it('should offer a parent and an administrator the same way in', () => {
        // Not an accident of the data — it is the shell's whole claim, the same one
        // `houseNavItemsFor` makes about the pills. If the door ever differs by role, the household
        // screens have started being administration and D13 has been undone by the entrance rather
        // than by the route table.
        expect(houseEntranceFor(parent)).toEqual(houseEntranceFor(child));
        expect(houseEntranceFor(administrator)).toEqual(houseEntranceFor(child));
    });

    it('should offer nobody the way in when nobody is signed in', () => {
        expect(houseEntranceFor(undefined)).toBeUndefined();
        expect(houseEntranceFor(null)).toBeUndefined();
    });

    it('should offer a member whose role never got set the way in', () => {
        // `none` is an unset enum rather than a role, and this shell asks only whether somebody is
        // signed in — see `resolveHouseAccess`. The door has to agree with the gate behind it, or a
        // member is invited through a door and then refused at it.
        expect(houseEntranceFor(memberWith(MemberRole.none))).toBeDefined();
    });

    it('should point at a path from the root of the application', () => {
        // ⚠ Absolute, always, and more so than the pills: the entrance is rendered OUTSIDE the shell
        // it points at, so there is no mount path for a relative target to resolve against even in
        // principle. `to='house'` would render `href="/house"` from the board by luck and
        // `href="/progress/house"` from the progress screen.
        expect(houseEntranceFor(child)?.to).toEqual('/house');
        expect(houseEntranceFor(child)?.to.startsWith('/')).toBe(true);
    });

    it('should land on the shell rather than on a screen inside it', () => {
        // One place decides where an unaddressed arrival goes — `landingHouseScreenFor` — so the
        // door and the shell cannot disagree after somebody reorders the pills. Naming `today` here
        // would be a second answer to that question, and second answers drift.
        expect(houseEntranceFor(child)?.to).toEqual(houseRoot);
        expect(houseEntranceFor(child)?.to).not.toEqual(housePathTo(housePaths.today));
    });
});

describe('when finding the way back out of the household', () => {
    it('should offer everybody who can be in there a way out', () => {
        // A door with no handle on the inside is half a door. Every pill in this shell points at
        // another household screen, so before this existed the only way back to the board was the
        // browser's back button — which a wall tablet in kiosk mode does not necessarily draw.
        expect(houseExitFor(child)).toBeDefined();
        expect(houseExitFor(parent)).toEqual(houseExitFor(child));
        expect(houseExitFor(administrator)).toEqual(houseExitFor(child));
    });

    it('should offer nobody a way out when nobody is signed in', () => {
        expect(houseExitFor(undefined)).toBeUndefined();
    });

    it('should point at the board', () => {
        expect(houseExitFor(child)?.to).toEqual(boardPath);
        expect(boardPath).toEqual('/');
    });

    it('should leave the shell rather than move around inside it', () => {
        // The assertion that separates a way out from a ninth pill. `HouseScreen` is a segment under
        // `/house`, so anything the exit points at that starts with `/house` is a screen this shell
        // already draws a pill for — and the exit would then be a door back into the room it is in.
        expect(houseExitFor(child)?.to.startsWith(houseRoot)).toBe(false);
    });

    it('should not be one of the pills', () => {
        // `/` is not a `HouseScreen` and must never be added as one: `housePathTo` cannot form it,
        // and the spec asserting that the pills are exactly the household's screens would start
        // lying about both.
        const everyPillPath: readonly string[] = Object.values(housePaths);

        expect(everyPillPath).not.toContain(boardPath);
    });
});

describe('when finding the way to what the house tells you', () => {
    it('should hang off the inbox', () => {
        // `Notifications/Preferences/Set` and its `ForMember` query are both
        // `[Roles(Child, Parent, Administrator)]`, and the only screen offering them was
        // `/parent/settings` — gated on `parent`. A child could neither change what her own inbox
        // told her nor read what it was set to. The screen already gated its one parent-only
        // control with `mayChooseQuietHours`; only the route was wrong.
        expect(inboxSettingsRoute.startsWith(`${housePaths.inbox}/`)).toBe(true);
    });

    it('should give a path from the root of the application', () => {
        // ⚠ Absolute. It is navigated to from the inbox, which sits one level up in the same
        // descendant `<Routes>` — the exact position where a relative target looks right and
        // resolves against the current location instead.
        expect(inboxSettingsPath).toEqual('/house/inbox/settings');
        expect(inboxSettingsPath).toEqual(`${houseRoot}/${inboxSettingsRoute}`);
    });

    it('should not be one of the pills', () => {
        // The whole reason it is a sub-route. Eight labelled pills already wrap on both surfaces,
        // and `housePaths` is what `houseNavItems` is built from — so adding it there would draw a
        // ninth for a screen somebody opens twice a year.
        const everyPillPath: readonly string[] = Object.values(housePaths);

        expect(everyPillPath).not.toContain(inboxSettingsRoute);
    });
});

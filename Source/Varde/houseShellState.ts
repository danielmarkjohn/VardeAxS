/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Who may open a household screen, and what the household shell draws.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The pure half of `HouseShell.tsx`, in the same relation to it that `appShellState.ts` is to
 * `AppShell.tsx`. No React, no server, no DOM — so every rule below is specified under
 * `for_houseShellState/` without rendering anything.
 *
 * ⚠ This module is a DELIBERATE near-duplicate of `appShellState.ts`, and merging the two is the
 * one change decision D13 rules out by name. The reasoning is on `resolveHouseAccess` below, and
 * the same paragraph is on `resolveAccess` in the other file — because whoever meets the two
 * functions without D13 in front of them will read them as an obvious merge.
 */

import { isParent, type ShellMember } from './appShellState';

/**
 * The household screens, as route segments under the shell's base path.
 *
 * Eight, matching the pill row. Nothing here is a parent screen: the authoring counterparts —
 * planning the week's meals, writing routine steps, handing out tasks, choosing what gets sent —
 * are segments of `parentPaths` instead.
 *
 * `upcoming` and `usually` were added after the first six. Both existed as built, specified React
 * surfaces with nowhere to be: `UpcomingPanel` was mounted nowhere at all, and `UsuallyPage` was
 * rendered as a footer panel underneath the meal week because `HouseShell` was not its module's
 * file to edit. Each is a sibling of the pill above it — `upcoming` is the long view of the
 * calendar, `usually` the long view of the kitchen — which is why both sit directly after theirs.
 */
export const housePaths = {
    today: 'today',
    calendar: 'calendar',
    upcoming: 'upcoming',
    meals: 'meals',
    usually: 'usually',
    lists: 'lists',
    routines: 'routines',
    inbox: 'inbox',
} as const;

/** One of the household screens. */
export type HouseScreen = (typeof housePaths)[keyof typeof housePaths];

/**
 * What a household screen requires of the member trying to open it.
 *
 * `'administrator'` is missing on purpose and must stay missing. Household setup — who lives here
 * and what they may do — stays on `/parent/household`, where the refusal already reads correctly
 * ("only the household administrator can change who lives here"). A screen in this shell that
 * refuses a child contradicts what the shell is for.
 */
export type HouseScreenRequirement =
    /** Anybody who is signed in, child included. Every screen in this shell today. */
    | 'member'
    /**
     * A parent or an administrator.
     *
     * Nothing uses it yet, and that is not an oversight: it is the second value that makes
     * `requires` a decision rather than a constant, and it is what the mutation in D13's header
     * flips the default to when checking that a child really is refused.
     */
    | 'parent';

/** A navigation entry in the household shell. */
export interface HouseNavItem {
    /** The route segment, relative to the shell's base path. */
    readonly path: HouseScreen;
    /**
     * Which label to draw.
     *
     * A plain key rather than a path into `strings`, because the six labels come from five
     * different locale modules — each pill is named by the module whose screen it opens, so
     * `HouseShell` owns the mapping and this file stays free of the string tree.
     */
    readonly labelKey:
        | 'today'
        | 'calendar'
        | 'upcoming'
        | 'meals'
        | 'usually'
        | 'lists'
        | 'routines'
        | 'inbox';
    /** The `Icon` name drawn beside the label. */
    readonly icon:
        | 'clock'
        | 'calendar'
        | 'arrow-right'
        | 'utensils'
        | 'star'
        | 'basket'
        | 'repeat'
        | 'inbox';
    /** What the screen requires. */
    readonly requires: HouseScreenRequirement;
}

/**
 * The household navigation, in the order it is drawn.
 *
 * Today is first and stays first. It is the only pill that answers all three of the household's
 * standing questions at once — what is happening, what is for dinner, what still has to be done —
 * so it is both the first tap and the landing screen. Everything after it narrows to one of the
 * three.
 */
export const houseNavItems: readonly HouseNavItem[] = [
    { path: housePaths.today, labelKey: 'today', icon: 'clock', requires: 'member' },
    { path: housePaths.calendar, labelKey: 'calendar', icon: 'calendar', requires: 'member' },
    { path: housePaths.upcoming, labelKey: 'upcoming', icon: 'arrow-right', requires: 'member' },
    { path: housePaths.meals, labelKey: 'meals', icon: 'utensils', requires: 'member' },
    { path: housePaths.usually, labelKey: 'usually', icon: 'star', requires: 'member' },
    { path: housePaths.lists, labelKey: 'lists', icon: 'basket', requires: 'member' },
    { path: housePaths.routines, labelKey: 'routines', icon: 'repeat', requires: 'member' },
    { path: housePaths.inbox, labelKey: 'inbox', icon: 'inbox', requires: 'member' },
] as const;

/** Why a household screen is or is not being rendered. */
export type HouseAccess =
    /** Nobody is signed in. */
    | 'signed-out'
    /** Signed in, but the screen wants a parent. Nothing in this shell asks for that today. */
    | 'not-allowed'
    /** Go ahead. */
    | 'allowed';

/**
 * Decides whether a member may open a household screen.
 *
 * Being signed in is the whole bar. Every query behind these screens is served to `Child`, `Parent`
 * and `Administrator` alike, and that is the product decision rather than an accident of the
 * backend: a ten-year-old writing down her own football training is the shared calendar working,
 * and "what's for dinner" has to be answerable by whoever is standing at the tablet.
 *
 * ⚠ **This is not `resolveAccess`, and it must never become it.** Decision D13 forbids the merge,
 * in two independent registers:
 *
 * - *Semantically:* `resolveAccess` answers one question — may this person into the parent
 *   surfaces — and the screens behind it are the payout queue and household setup. Teaching it a
 *   requirement that makes its default answer permissive for one caller means the next person to
 *   read it has to know which caller they are, in front of the only screens in this app that move
 *   money. Two functions that always mean one thing beat one function that means two.
 * - *Mechanically:* `appShellState.ts` is the file every parallel frontend agent would otherwise
 *   touch. A separate module makes their diffs disjoint by construction rather than by discipline.
 *
 * The duplication is the decision, not an oversight. If this looks like dead weight, read D13
 * before deleting it.
 *
 * Like its counterpart this is a usability gate, not a security boundary — a member who forces a
 * URL gets an unauthorized result from the server, not somebody else's data.
 *
 * A member whose role never got set is let through, which is the one place this deliberately
 * diverges from `resolveAccess`. `MemberRole.none` is an unset enum rather than a role, and the
 * question here is only whether somebody is signed in; refusing her would be the parent shell's
 * rule leaking into a shell that does not have it.
 *
 * @param member The signed-in member, or nothing when signed out.
 * @param requires What the screen asks for. Defaults to `'member'`.
 * @returns Whether to render the screen, or which refusal to draw instead.
 */
export const resolveHouseAccess = (
    member: ShellMember | null | undefined,
    requires: HouseScreenRequirement = 'member'
): HouseAccess => {
    if (!member) return 'signed-out';
    if (requires === 'parent' && !isParent(member.role)) return 'not-allowed';
    return 'allowed';
};

/**
 * The navigation entries a member should actually see.
 *
 * Every entry, for everybody signed in — which is the point, and is why this looks like a filter
 * over nothing. It is here so a future `requires: 'parent'` screen cannot be added without the
 * pill row learning about it, the way `navItemsFor` already hides Household from a parent.
 *
 * @param member The signed-in member, or nothing when signed out.
 * @returns The entries to draw, in order.
 */
export const houseNavItemsFor = (member: ShellMember | null | undefined): readonly HouseNavItem[] =>
    houseNavItems.filter(item => resolveHouseAccess(member, item.requires) === 'allowed');

/**
 * The screen a member should land on when they open the shell with no screen named.
 *
 * Always the agenda for anybody who can see it: one tap from the board reaches the screen that says
 * what is happening today, and the pills carry the rest.
 *
 * @param member The signed-in member, or nothing when signed out.
 * @returns The landing screen, or `undefined` when there is nothing this member may open.
 */
export const landingHouseScreenFor = (
    member: ShellMember | null | undefined
): HouseScreen | undefined => houseNavItemsFor(member)[0]?.path;

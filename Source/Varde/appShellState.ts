import type { PageShellVariant } from 'Components';
import type { SurfaceMode } from 'DesignSystem';

import { MemberRole } from './Household/MemberId';

/**
 * The slice of the signed-in member the gate actually reads.
 *
 * Structural and deliberately minimal: `CurrentMember` from `Identity/identityApi` satisfies it, so
 * the shell passes the context's member straight in, while these functions stay pure and specifiable
 * without a `Guid`, a cookie or a fetch anywhere near them. Role is the only thing a gate decides
 * on; anything else here would be a field this module does not use.
 */
export interface ShellMember {
    /** What the member is allowed to do. */
    readonly role: MemberRole;
}

/**
 * The parent screens, as route segments under the shell's base path.
 *
 * The last four are authoring counterparts to screens in the household shell: `tasks` hands work
 * out while `/house/lists` is kept together, `kitchen` plans the week while `/house/meals` answers
 * what is for dinner, `routineplans` writes the steps while `/house/routines` walks them, and
 * `settings` decides what gets sent while `/house/inbox` is where it arrives.
 *
 * Calendar has no entry here on purpose. Scheduling is open to `Child`, `Parent` and
 * `Administrator`, so its controls live in a sheet on `/house/calendar` and the server refuses what
 * it should — see decision D13.
 */
export const parentPaths = {
    payouts: 'payouts',
    chores: 'chores',
    rewards: 'rewards',
    household: 'household',
    family: 'family',
    tasks: 'tasks',
    kitchen: 'kitchen',
    routineplans: 'routineplans',
    settings: 'settings',
} as const;

/** One of the parent screens. */
export type ParentScreen = (typeof parentPaths)[keyof typeof parentPaths];

/** What a screen requires of the member trying to open it. */
export type ScreenRequirement =
    /** Any parent or administrator. */
    | 'parent'
    /** The administrator alone — household setup. */
    | 'administrator';

/** A navigation entry in the parent shell. */
export interface ParentNavItem {
    /** The route segment, relative to the shell's base path. */
    readonly path: ParentScreen;
    /** Path into `strings.parent.nav` for the label. */
    readonly labelKey:
        | 'payouts'
        | 'chores'
        | 'rewards'
        | 'household'
        | 'family'
        | 'tasks'
        | 'kitchen'
        | 'routineplans'
        | 'settings';
    /** The `Icon` name drawn beside the label. */
    readonly icon:
        | 'hand-coins'
        | 'list'
        | 'trophy'
        | 'users'
        | 'house'
        | 'utensils'
        | 'repeat'
        | 'settings';
    /** What the screen requires. */
    readonly requires: ScreenRequirement;
}

/**
 * The parent navigation, in the order it is drawn.
 *
 * Pay out is first and stays first. It is the only screen with a deadline attached — the whole
 * reward loop hinges on a parent actually settling, and a queue nobody is shown is a promise that
 * quietly breaks. Everything after it is setup a household touches a few times a year.
 *
 * The four authoring screens come last, after the chore-and-reward economy they are not part of.
 * All four are `'parent'` rather than `'administrator'`: planning a week of dinners is not the same
 * kind of act as deciding who lives here.
 */
export const parentNavItems: readonly ParentNavItem[] = [
    { path: parentPaths.payouts, labelKey: 'payouts', icon: 'hand-coins', requires: 'parent' },
    { path: parentPaths.chores, labelKey: 'chores', icon: 'list', requires: 'parent' },
    { path: parentPaths.rewards, labelKey: 'rewards', icon: 'trophy', requires: 'parent' },
    { path: parentPaths.family, labelKey: 'family', icon: 'house', requires: 'parent' },
    { path: parentPaths.household, labelKey: 'household', icon: 'users', requires: 'administrator' },
    { path: parentPaths.tasks, labelKey: 'tasks', icon: 'list', requires: 'parent' },
    { path: parentPaths.kitchen, labelKey: 'kitchen', icon: 'utensils', requires: 'parent' },
    { path: parentPaths.routineplans, labelKey: 'routineplans', icon: 'repeat', requires: 'parent' },
    { path: parentPaths.settings, labelKey: 'settings', icon: 'settings', requires: 'parent' },
] as const;

/**
 * Whether a role may open the parent surfaces at all.
 * @param role The member's role.
 * @returns True for a parent or an administrator.
 */
export const isParent = (role: MemberRole | undefined): boolean =>
    role === MemberRole.parent || role === MemberRole.administrator;

/**
 * Whether a role may change who lives in the household.
 * @param role The member's role.
 * @returns True for the administrator only.
 */
export const isAdministrator = (role: MemberRole | undefined): boolean =>
    role === MemberRole.administrator;

/**
 * Which `PageShell` layout the parent shell draws on a given surface.
 *
 * ⚠ **A wall tablet opening a parent screen used to get the phone's column**, which is `38rem` —
 * and `rem` is exactly what `html[data-surface='kiosk']` rescales, so the column was 760 CSS px
 * with 20 px type inside it however large the display was. That is why `/parent/chores`,
 * `/parent/rewards` and `/parent/kitchen` all lost their right-hand columns off the edge on the
 * kiosk: an admin table was being asked to fit a handset.
 *
 * `'wall'` is the kiosk's full width and gutters, and it scrolls. The old comment here got half of
 * this right — it correctly refused the `kiosk` variant, which is `overflow-hidden` and the wrong
 * shape for a table — and then took the phone's column as the only alternative, because until
 * `'wall'` existed there was no other. Width and scrolling were one knob.
 *
 * The same mapping is in `houseShellState.houseShellVariantFor`, and the full reasoning is written
 * out there. Two copies rather than one shared helper, for the reason decision D13 gives about the
 * two shells generally: these files stay independent so parallel work on either does not collide in
 * the other.
 *
 * @param surface The device's persisted surface mode.
 * @returns The page layout to draw.
 */
export const parentShellVariantFor = (surface: SurfaceMode): PageShellVariant =>
    surface === 'kiosk' ? 'wall' : surface;

/** Why a screen is or is not being rendered. */
export type ShellAccess =
    /** Nobody is signed in. */
    | 'signed-out'
    /** Signed in, but a child. */
    | 'not-allowed'
    /** Signed in as a parent, asking for an administrator-only screen. */
    | 'administrator-only'
    /** Go ahead. */
    | 'allowed';

/**
 * Decides whether a member may open a screen.
 *
 * The three refusals are distinct on purpose: they are different situations for the person holding
 * the device, and collapsing them into one "no" produces a screen that tells a child to sign in
 * when she already has.
 *
 * This is a usability gate, not a security boundary. Every query and command behind these screens
 * carries its own `Roles` on the server — see `PayoutQueueEntry.Outstanding`, `Define`, `Add` — so a
 * member who forces the URL gets an empty, unauthorized result rather than someone else's data.
 *
 * ⚠ **`resolveHouseAccess` in `houseShellState.ts` is not a copy of this waiting to be merged.**
 * Decision D13 forbids the merge by name, and it will look like an obvious tidy-up to anyone who
 * meets the two functions without that file in front of them. This one means exactly one thing —
 * *may this person into the parent surfaces* — and the screens behind it are the payout queue and
 * household setup. Teaching it a requirement that lets an ordinary member through would make the
 * default answer of a refusing function permissive for one of its callers, in front of the only
 * screens in this app that move money; and it would put the file every parallel frontend change
 * has to edit back in the middle of all of them. Widen nothing here for the sake of `/house/*`.
 *
 * @param member The signed-in member, or nothing when signed out.
 * @param requires What the screen asks for. Defaults to `'parent'`.
 * @returns Whether to render the screen, or which refusal to draw instead.
 */
export const resolveAccess = (
    member: ShellMember | null | undefined,
    requires: ScreenRequirement = 'parent'
): ShellAccess => {
    if (!member) return 'signed-out';
    if (!isParent(member.role)) return 'not-allowed';
    if (requires === 'administrator' && !isAdministrator(member.role)) return 'administrator-only';
    return 'allowed';
};

/**
 * The navigation entries a member should actually see.
 *
 * A parent is not shown a Household tab that refuses them — an entry that exists only to reject the
 * person who taps it is a worse experience than one that was never drawn.
 *
 * @param member The signed-in member, or nothing when signed out.
 * @returns The entries to draw, in order.
 */
export const navItemsFor = (member: ShellMember | null | undefined): readonly ParentNavItem[] =>
    parentNavItems.filter(item => resolveAccess(member, item.requires) === 'allowed');

/**
 * The screen a member should land on when they open the shell with no screen named.
 *
 * Always the payout queue for anyone who can see it, because it is the only parent screen with
 * anything time-sensitive on it.
 *
 * @param member The signed-in member, or nothing when signed out.
 * @returns The landing screen, or `undefined` when there is nothing this member may open.
 */
export const landingScreenFor = (member: ShellMember | null | undefined): ParentScreen | undefined =>
    navItemsFor(member)[0]?.path;

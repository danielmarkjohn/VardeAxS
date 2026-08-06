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

/** The parent screens, as route segments under the shell's base path. */
export const parentPaths = {
    payouts: 'payouts',
    chores: 'chores',
    rewards: 'rewards',
    household: 'household',
    family: 'family',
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
    readonly labelKey: 'payouts' | 'chores' | 'rewards' | 'household' | 'family';
    /** The `Icon` name drawn beside the label. */
    readonly icon: 'hand-coins' | 'list' | 'trophy' | 'users' | 'house';
    /** What the screen requires. */
    readonly requires: ScreenRequirement;
}

/**
 * The parent navigation, in the order it is drawn.
 *
 * Pay out is first and stays first. It is the only screen with a deadline attached — the whole
 * reward loop hinges on a parent actually settling, and a queue nobody is shown is a promise that
 * quietly breaks. Everything after it is setup a household touches a few times a year.
 */
export const parentNavItems: readonly ParentNavItem[] = [
    { path: parentPaths.payouts, labelKey: 'payouts', icon: 'hand-coins', requires: 'parent' },
    { path: parentPaths.chores, labelKey: 'chores', icon: 'list', requires: 'parent' },
    { path: parentPaths.rewards, labelKey: 'rewards', icon: 'trophy', requires: 'parent' },
    { path: parentPaths.family, labelKey: 'family', icon: 'house', requires: 'parent' },
    { path: parentPaths.household, labelKey: 'household', icon: 'users', requires: 'administrator' },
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

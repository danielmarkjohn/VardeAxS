import type { PageShellVariant } from 'Components';
import type { SurfaceMode } from 'DesignSystem';

import { MemberRole } from './Household/MemberRole';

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
 * `home` is first and is the landing. It is the only screen here that does no work of its own: it
 * composes three queries that already exist and hands the parent back to the screen that owns each
 * one. Everything after it is a place work actually happens.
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
    home: 'home',
    payouts: 'payouts',
    chores: 'chores',
    rewards: 'rewards',
    household: 'household',
    periods: 'periods',
    family: 'family',
    tasks: 'tasks',
    kitchen: 'kitchen',
    routineplans: 'routineplans',
    upkeep: 'upkeep',
    settings: 'settings',
} as const;

/** One of the parent screens. */
export type ParentScreen = (typeof parentPaths)[keyof typeof parentPaths];

/**
 * Where the parent shell is mounted, as `App.tsx` mounts it.
 *
 * Must match `<Route path='/parent/*' element={<AppShell />} />` and there is no way to derive it
 * from here — a descendant `<Routes>` is deliberately ignorant of the path it hangs off.
 */
export const parentRoot = '/parent';

/**
 * The absolute path of a parent screen.
 *
 * ⚠ **Absolute, and that is the whole point of this function.** A bare `to='payouts'` on a `NavLink`
 * rendered inside a descendant `<Routes>` does not resolve against the shell's mount path — it
 * resolves against **the current location**. Measured in a browser: standing on `/parent/home`, the
 * nine pills rendered `href="/parent/home/payouts"`, `href="/parent/home/chores"` and so on, none of
 * which any route matches. They fell through to the shell's catch-all, whose `<Navigate>` was
 * relative for the same reason, so each redirect appended another segment: one tap produced a URL
 * with two hundred `/home` segments in it and a page with navigation and no screen under it.
 *
 * Nothing in the suite can see this. The paths are right, the routes are right, every spec here
 * passes, and the bug lives entirely in what the router resolves a relative string against at
 * runtime — which is why it survived until somebody pointed a browser at the shell.
 *
 * ⚠ `houseShellState` has the identical defect and this is not the place to fix it; decision D13
 * keeps the two shells independent, and a shared helper is exactly the merge it forbids. The house
 * shell needs its own copy of this reasoning and its own `houseRoot`.
 *
 * @param screen The screen to link to.
 * @returns The path from the root of the application.
 */
export const parentPathTo = (screen: ParentScreen): string => `${parentRoot}/${screen}`;

/**
 * The segment one member's helping board hangs off.
 *
 * Stated once, and both the route pattern and the path builder below are derived from it, because
 * two literals spelling the same segment is how a screen comes to be mounted at a path nothing links
 * to.
 */
const helpingSegment = 'helping';

/**
 * The route pattern for helping with one member's board.
 *
 * ⚠ **Deliberately not a member of {@link parentPaths}.** Every value in that object is a whole
 * screen a pill can point at, and {@link parentPathTo} is typed to take one — so a pattern carrying
 * `:memberId` there would type-check into a link that navigates to a literal colon. This screen is
 * never a pill: it names a person, so it is reached by tapping her on `/parent/family` and by
 * {@link parentPathToHelping} alone.
 */
export const parentHelpingRoute = `${helpingSegment}/:memberId`;

/**
 * Where helping with one member's board lives, from the root of the application.
 *
 * ⚠ Absolute, for exactly the reason {@link parentPathTo} is: a relative target inside the shell's
 * descendant `<Routes>` resolves against the current location, and the location this is most often
 * navigated *from* is `/parent/family` — so a bare `helping/<id>` would resolve to
 * `/parent/family/helping/<id>`, which no route matches.
 *
 * @param memberId The member whose board is being helped with.
 * @returns The path from the root of the application.
 */
export const parentPathToHelping = (memberId: string): string =>
    `${parentRoot}/${helpingSegment}/${memberId}`;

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
    /**
     * Which label the pill carries.
     *
     * Not a path into `strings.parent.nav` any more: `home` is named by the module that owns its
     * words, the same way every pill in the household shell is. `AppShell.labelFor` resolves it.
     */
    readonly labelKey:
        | 'home'
        | 'payouts'
        | 'chores'
        | 'rewards'
        | 'household'
        | 'periods'
        | 'family'
        | 'tasks'
        | 'kitchen'
        | 'routineplans'
        | 'upkeep'
        | 'settings';
    /** The `Icon` name drawn beside the label. */
    readonly icon:
        | 'map-pin'
        | 'hand-coins'
        | 'list'
        | 'trophy'
        | 'users'
        | 'house'
        | 'calendar'
        | 'utensils'
        | 'repeat'
        | 'wrench'
        | 'settings';
    /** What the screen requires. */
    readonly requires: ScreenRequirement;
}

/**
 * The parent navigation, in the order it is drawn.
 *
 * **Home is first and is therefore the landing.** Pay out held that place, on the reasoning that it
 * is the only screen with a deadline attached and that a queue nobody is shown is a promise that
 * quietly breaks. That reasoning was right and is now better served one level up: the home leads with
 * what is owed, so a parent still opens the app onto the money, and now also sees the two other open
 * loops — the unread notices decision D15 promised would appear on a surface a parent already opens,
 * and the household tasks whose day has come — instead of only the one screen that happened to be
 * first in a list.
 *
 * ⚠ Home earns that place by composing three queries and doing nothing else. It must never become a
 * dashboard: the second tile is where a chart gets proposed, and a chart about a person is the
 * compliance surface `NEURODIVERGENCE.md` §6.13 refuses. The rule is written into
 * `parentHomeState.ts`.
 *
 * The `map-pin` glyph is the one mark in the set that is not already spoken for, and it happens to
 * be the right one: a *varde* is a waymarker, and this is the point the parent surfaces are read
 * from. `house` belongs to the family screen and `inbox` to the household shell's own pill.
 *
 * Pay out stays second, ahead of everything else. The four authoring screens come last, after the
 * chore-and-reward economy they are not part of. All four are `'parent'` rather than
 * `'administrator'`: planning a week of dinners is not the same kind of act as deciding who lives
 * here.
 *
 * ⚠ **`periods` is `'parent'` and sits beside `household` rather than inside it, which is a defect
 * being closed.** `Declare` and `Withdraw` are `[Roles(Parent, Administrator)]` — `Declare.cs`:
 * *"announcing one is an adult act"* — and the only screen offering them was `/parent/household`,
 * gated on `administrator`. In this household that meant Pappa, a Parent, could not say the house
 * was away and could not take it back. The route was narrower than the command by one rank.
 *
 * A screen of its own rather than a wider door, because relaxing `/parent/household` to `'parent'`
 * would hand a Parent the `Members/Add` and `Members/SetPin` controls, which are
 * `[Roles(Administrator)]` and would only ever fail. Gating those is the Kitchen pattern and it is
 * an edit inside `Household/Members/`. `HouseholdView` names both closures itself and calls them the
 * owner's; this is the one that can be made from here. The administrator meets the panel twice until
 * `<PeriodsPanel />` comes out of `HouseholdView`, which is the follow-up.
 */
export const parentNavItems: readonly ParentNavItem[] = [
    { path: parentPaths.home, labelKey: 'home', icon: 'map-pin', requires: 'parent' },
    {
        path: parentPaths.payouts,
        labelKey: 'payouts',
        icon: 'hand-coins',
        requires: 'parent',
    },
    { path: parentPaths.chores, labelKey: 'chores', icon: 'list', requires: 'parent' },
    {
        path: parentPaths.rewards,
        labelKey: 'rewards',
        icon: 'trophy',
        requires: 'parent',
    },
    { path: parentPaths.family, labelKey: 'family', icon: 'house', requires: 'parent' },
    {
        path: parentPaths.household,
        labelKey: 'household',
        icon: 'users',
        requires: 'administrator',
    },
    {
        path: parentPaths.periods,
        labelKey: 'periods',
        icon: 'calendar',
        requires: 'parent',
    },
    { path: parentPaths.tasks, labelKey: 'tasks', icon: 'list', requires: 'parent' },
    {
        path: parentPaths.kitchen,
        labelKey: 'kitchen',
        icon: 'utensils',
        requires: 'parent',
    },
    {
        path: parentPaths.routineplans,
        labelKey: 'routineplans',
        icon: 'repeat',
        requires: 'parent',
    },
    { path: parentPaths.upkeep, labelKey: 'upkeep', icon: 'wrench', requires: 'parent' },
    {
        path: parentPaths.settings,
        labelKey: 'settings',
        icon: 'settings',
        requires: 'parent',
    },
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
    requires: ScreenRequirement = 'parent',
): ShellAccess => {
    if (!member) return 'signed-out';
    if (!isParent(member.role)) return 'not-allowed';
    if (requires === 'administrator' && !isAdministrator(member.role))
        return 'administrator-only';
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
export const navItemsFor = (
    member: ShellMember | null | undefined,
): readonly ParentNavItem[] =>
    parentNavItems.filter((item) => resolveAccess(member, item.requires) === 'allowed');

/**
 * The screen a member should land on when they open the shell with no screen named.
 *
 * The home, for anyone who can see it — the one screen that answers "what needs me" without the
 * parent having to guess which of nine pills holds it. It is first in {@link parentNavItems} and
 * this reads the first entry rather than naming a screen, so the landing and the leftmost pill can
 * never disagree.
 *
 * @param member The signed-in member, or nothing when signed out.
 * @returns The landing screen, or `undefined` when there is nothing this member may open.
 */
export const landingScreenFor = (
    member: ShellMember | null | undefined,
): ParentScreen | undefined => navItemsFor(member)[0]?.path;

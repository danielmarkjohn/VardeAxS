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

import type { PageShellVariant } from 'Components';
import type { SurfaceMode } from 'DesignSystem';

import { isParent, type ShellMember } from './appShellState';

/**
 * The household screens, as route segments under the shell's base path.
 *
 * Eight, matching the pill row. Nothing here is a parent screen: the authoring counterparts —
 * planning the week's meals, writing routine steps, handing out tasks, choosing what gets sent —
 * are segments of `parentPaths` instead.
 *
 * `upcoming` and `usually` were added after the first six that decision D13 named. Both existed as
 * built, specified React surfaces with nowhere to be: `UpcomingPanel` was mounted nowhere at all,
 * and `UsuallyPage` was rendered as a footer panel underneath the meal week because `HouseShell`
 * was not its module's file to edit. `upcoming` is the long view of the calendar and `usually` the
 * long view of the kitchen.
 *
 * `tasks` is the ninth, and it is here because `Planning/Tasks/Add`, `Complete` and `Reopen` are all
 * `[Roles(Child, Parent, Administrator)]` and every one of them says so in its own remarks —
 * `Add.cs`: *"Open to everyone. A child who writes «fikse sykkelen min» has done the household a
 * favour."* The only screen was `/parent/tasks`, so she could not write one, tick one or undo a
 * mistaken tick. `TaskBoardPage` needed nothing: `canManage` already wraps Drop and Reassign, which
 * are the two genuinely parent-only commands on it. The parent shell keeps its own route — handing
 * work out is a different act from noticing that the bike is broken.
 */
export const housePaths = {
    today: 'today',
    routines: 'routines',
    meals: 'meals',
    calendar: 'calendar',
    lists: 'lists',
    tasks: 'tasks',
    inbox: 'inbox',
    upcoming: 'upcoming',
    usually: 'usually',
} as const;

/** One of the household screens. */
export type HouseScreen = (typeof housePaths)[keyof typeof housePaths];

/**
 * Where the household shell is mounted.
 *
 * A separate constant from the parent shell's, and deliberately not shared with it. Decision D13
 * keeps the two shells independent, and one helper serving both is exactly the merge it forbids —
 * so this file carries its own copy of the reasoning below rather than importing it.
 */
export const houseRoot = '/house';

/**
 * The absolute path of a household screen.
 *
 * ⚠ **Absolute, and that is the whole point of this function.** A bare `to='routines'` on a
 * `NavLink` rendered inside a descendant `<Routes>` does not resolve against the shell's mount
 * path — it resolves against **the current location**. Standing on `/house/today`, the eight pills
 * render `href="/house/today/routines"` and so on, which no route matches. They fall through to
 * the shell's catch-all, whose `<Navigate>` is relative for the same reason, so each redirect
 * appends another segment: one tap walks the URL off into hundreds of segments and lands on a page
 * with navigation and nothing underneath it.
 *
 * Nothing in the suite can see this. The paths are right, the routes are right, every spec passes,
 * and the defect lives entirely in what the router resolves a relative string against at runtime.
 * It was found in the parent shell by pointing a browser at it, and this shell had it too.
 *
 * @param screen The screen to link to.
 * @returns The path from the root of the application.
 */
export const housePathTo = (screen: HouseScreen): string => `${houseRoot}/${screen}`;

/**
 * The notification-settings screen, as a route under the inbox.
 *
 * ── Why it is a sub-route rather than a ninth pill ───────────────────────────────────────────────
 *
 * `Notifications/Preferences/Set` is `[Roles(Child, Parent, Administrator)]` and its `ForMember`
 * query is too, and both sat behind `/parent/settings`, which `AppShell` gates on `parent`. So a
 * child could not choose what her own inbox told her, and could not read the setting either. The
 * screen was already built for this: `notificationSettingsState.mayChooseQuietHours` gates the one
 * genuinely parent-only control on the page, exactly the way Kitchen gates `canAuthor` / `canPlan`.
 * Only the route was wrong.
 *
 * It hangs off the inbox rather than standing beside it because that is where a person goes looking
 * for it — the question "why am I being told this" is asked while reading the thing being told —
 * and because eight pills already wrap on both surfaces. `calendar/:eventId` and `lists/:listId` are
 * the same shape: a screen inside a screen, reached by a control rather than by a pill.
 *
 * ⚠ **It is deliberately not a `HouseScreen`.** Adding it to {@link housePaths} would put it in
 * {@link houseNavItems} — the spec asserting that the pills are exactly the household's screens sees
 * to that — and a ninth pill is what this shape exists to avoid.
 *
 * Both forms are derived from one string. The route wants the segment relative to the shell's mount
 * path and every navigation wants it absolute, and writing `'inbox/settings'` out twice is how the
 * two silently stop agreeing.
 */
const inboxSettingsSegment = 'settings';

/** The settings route, relative to the shell's mount path, as `HouseShell` declares it. */
export const inboxSettingsRoute = `${housePaths.inbox}/${inboxSettingsSegment}`;

/**
 * The settings screen's path from the root of the application.
 *
 * ⚠ Absolute, for the reason on {@link housePathTo}. It is navigated to from the inbox, which is one
 * level up in the same descendant `<Routes>` — the exact position where a relative target looks
 * right and resolves against the current location instead.
 */
export const inboxSettingsPath = `${houseRoot}/${inboxSettingsRoute}`;

/**
 * One list, as a route under the lists overview.
 *
 * Same shape and same reason as {@link inboxSettingsRoute}: the route table wants the segment
 * relative to the shell's mount path and every navigation wants it absolute, and writing
 * `'lists/:listId'` out twice is how the two silently stop agreeing.
 */
export const listDetailRoute = `${housePaths.lists}/:listId`;

/**
 * The path of one list, from the root of the application.
 *
 * @param listId The list's id, as a string.
 * @returns The path from the root of the application.
 */
export const listDetailPathTo = (listId: string): string =>
    `${houseRoot}/${housePaths.lists}/${listId}`;

/** One calendar event, as a route under the calendar. */
export const eventDetailRoute = `${housePaths.calendar}/:eventId`;

/**
 * A household screen a calendar entry can be opened from.
 *
 * Exactly the three that call {@link eventDetailPathTo}, and it is a closed set rather than
 * `HouseScreen` on purpose: an origin nothing produces is a forged one, and answering it would let
 * a hand-typed URL send *back* to the meal week. A fourth screen that starts opening entries has to
 * be added here, and the spec beside {@link eventOrigins} is what says so.
 */
export type HouseOrigin = 'today' | 'calendar' | 'upcoming';

/** The screens an entry may be opened from, as a set to validate against. */
export const eventOrigins: readonly HouseOrigin[] = ['today', 'calendar', 'upcoming'];

/**
 * The search-parameter name an origin travels in.
 *
 * ⚠ **A query parameter rather than React Router's location `state`, and on a wall tablet that is
 * the difference between working and not.** `state` lives in the history entry and is gone the
 * moment the page reloads — and a kiosk browser reloading is precisely the situation where somebody
 * is already stuck. A parameter survives a reload, a bookmark and a link passed between two phones
 * in the house, and its absence degrades to exactly the old behaviour rather than to a crash.
 *
 * It is also readable, which matters here: with no address bar there is nothing else that can say
 * where a screen thinks it came from.
 */
export const houseOriginParam = 'from';

/**
 * Where an entry opened without an origin goes back to.
 *
 * The calendar, which is what every entry did before origins existed. A shared link and a stale
 * bookmark both land here, and both are correct: the week grid is the screen that can show an entry
 * in its context, so it is the right answer when nothing better is known.
 */
export const defaultEventOrigin: HouseOrigin = 'calendar';

/**
 * The origin carried in a location's search string, if it is one this shell issues.
 *
 * @param search The location's search string, with or without its leading `?`.
 * @returns The origin, or `undefined` when there is not a usable one in there.
 */
export const readHouseOrigin = (search: string | undefined): HouseOrigin | undefined => {
    if (!search) return undefined;

    const value = new URLSearchParams(search).get(houseOriginParam);
    return eventOrigins.find(origin => origin === value);
};

/**
 * The path of one calendar event, from the root of the application.
 *
 * Four screens open an event — the agenda, the week, the long view and the event itself — and all
 * four wrote `` `/house/calendar/${eventId}` `` out by hand. Absolute, so all four were *correct*;
 * they were simply four copies of one string, and the fourth was added by reading the third.
 *
 * @param eventId The event's id, as a string.
 * @param from The screen the entry is being opened from, so *back* can return to it.
 * @returns The path from the root of the application.
 */
export const eventDetailPathTo = (eventId: string, from?: HouseOrigin): string => {
    const path = `${houseRoot}/${housePaths.calendar}/${eventId}`;
    return from ? `${path}?${houseOriginParam}=${from}` : path;
};

/**
 * A household screen that sits inside another one, reached by a control rather than by a pill.
 *
 * `inbox/settings` is deliberately not among them: it has no back control, because the Inbox pill
 * above it is a `NavLink` without `end` and therefore reads as active on that route, so tapping it
 * returns. An entry here that nothing calls would be exactly the "decision nobody can reach" this
 * project keeps producing, in miniature.
 */
export type HouseInnerScreen =
    /** One list, at `/house/lists/:listId`. */
    | 'list-detail'
    /** One calendar event, at `/house/calendar/:eventId`. */
    | 'event-detail';

/**
 * Where *back* goes from a screen inside a screen.
 *
 * ── Why this is a function and not a `navigate('..')` ────────────────────────────────────────────
 *
 * ⚠ **`'..'` traverses the ROUTE hierarchy, not the URL path, and inside a descendant `<Routes>`
 * those two are not the same thing.** This shell is mounted as `<Route path='/house/*'>`, so the
 * route *above* `lists/:listId` is the splat route itself, whose path is `/house` — not
 * `/house/lists`, which is a sibling route in the same descendant table rather than a parent of it.
 * So `navigate('..')` from a list landed on `/house`, which the index route then redirected to the
 * landing screen.
 *
 * Measured in a browser on 2026-08-11, signed in as Emily and again as Pappa, from three different
 * starting locations — the overview, the Today pill, and a deep link straight to the list's URL —
 * all three gave the same answer: **tapping *All the lists* on `/house/lists/<id>` landed on
 * `/house/today`.** Putting a list away did the same, which is the worse half: a parent archives a
 * list and is thrown to the agenda, so the one screen that would show the list gone is the one
 * screen they are not returned to.
 *
 * This is the same defect class as the one on {@link housePathTo} and a different animal from it.
 * That one walked the URL off into hundreds of segments and was unmissable once seen; this one
 * lands on a real screen that renders perfectly, one level higher than the person asked for. On a
 * wall tablet with no address bar and no browser chrome, "back" quietly meaning "somewhere else
 * entirely" is not an annoyance a seven-year-old can reason her way out of.
 *
 * Nothing in the suite can see either. The paths are right, the routes are right, every spec
 * passes, and the defect lives entirely in what the router resolves at runtime.
 *
 * ── Why the origin is carried rather than worked out ─────────────────────────────────────────────
 *
 * ⚠ **This function used to answer one destination per inner screen, and for a calendar entry that
 * was wrong from two of the three screens that open one.** An entry tapped on today's agenda sent
 * the reader to the week grid; so did one tapped in the long view. Nobody asked to go to the week
 * grid, and on a wall tablet there is no address bar and no browser chrome to reason a way out
 * with — a seven-year-old is simply somewhere else now.
 *
 * The origin travels in the URL and is never *inferred*. Inferring it from the entry's date was the
 * obvious alternative and it is wrong in both directions: an entry that is on today shows on the
 * week grid too, and an entry three weeks out shows on the long view *and* the week — so the date
 * cannot distinguish the three screens, and a rule built on it would send a person back to a screen
 * they had never been on. Where somebody came from is a fact only the tap knows.
 *
 * An absent origin still answers the calendar, so a shared link, a bookmark and every caller that
 * has not been taught to pass one behave exactly as they did before.
 *
 * @param screen The inner screen being left.
 * @param from Where it was opened from, when the location says so.
 * @returns The path from the root of the application.
 */
export const houseReturnFrom = (screen: HouseInnerScreen, from?: HouseOrigin): string =>
    from
        ? housePathTo(from)
        : housePathTo(screen === 'list-detail' ? housePaths.lists : defaultEventOrigin);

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
     * A plain key rather than a path into `strings`, because the labels come from five different
     * locale modules — each pill is named by the module whose screen it opens, so `HouseShell` owns
     * the mapping and this file stays free of the string tree.
     */
    readonly labelKey:
        | 'today'
        | 'calendar'
        | 'upcoming'
        | 'meals'
        | 'usually'
        | 'lists'
        | 'tasks'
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
        | 'list'
        | 'repeat'
        | 'inbox';
    /** What the screen requires. */
    readonly requires: HouseScreenRequirement;
}

/**
 * The household navigation, in the order it is drawn.
 *
 * **Ordered by how often a household opens the screen, and the first two are the child's.** Eight
 * labelled pills do not fit one line on a phone and barely fit one on the wall tablet, so this row
 * wraps — and the first line is the only one a glance ever reaches. What is on it therefore has to
 * be decided rather than inherited.
 *
 * Today is first and stays first, which decision D13 fixes: it is the only pill that answers all
 * three of the household's standing questions at once — what is happening, what is for dinner, what
 * still has to be done. Routines is second because it is the one screen a seven-year-old opens by
 * herself every single morning, and it used to be seventh. Meals is third because *"what's for
 * dinner"* is the most-asked question in the house and has to be answerable by whoever is standing
 * at the tablet. Calendar, Lists, Tasks and Inbox follow.
 *
 * Tasks sits directly after Lists because the two are the same reflex — something has to be got, or
 * something has to be done — and a household that has just written *melk* on a list is one tap from
 * writing *ring rørleggeren*. Ahead of Inbox, because a list of undone work is opened more often
 * than a record of finished work.
 *
 * **The two long views come last.** `upcoming` and `usually` answer questions nobody asks daily —
 * what is coming further out than this week, what this house has a history of eating — and they
 * used to sit second and fifth, directly after the screen each is the long view of. That adjacency
 * read well in a list and cost the two screens a child actually uses their place on the first line.
 * Being last is not being hidden: both are still drawn, still one tap, still `'member'`.
 */
export const houseNavItems: readonly HouseNavItem[] = [
    { path: housePaths.today, labelKey: 'today', icon: 'clock', requires: 'member' },
    { path: housePaths.routines, labelKey: 'routines', icon: 'repeat', requires: 'member' },
    { path: housePaths.meals, labelKey: 'meals', icon: 'utensils', requires: 'member' },
    { path: housePaths.calendar, labelKey: 'calendar', icon: 'calendar', requires: 'member' },
    { path: housePaths.lists, labelKey: 'lists', icon: 'basket', requires: 'member' },
    { path: housePaths.tasks, labelKey: 'tasks', icon: 'list', requires: 'member' },
    { path: housePaths.inbox, labelKey: 'inbox', icon: 'inbox', requires: 'member' },
    { path: housePaths.upcoming, labelKey: 'upcoming', icon: 'arrow-right', requires: 'member' },
    { path: housePaths.usually, labelKey: 'usually', icon: 'star', requires: 'member' },
] as const;

/**
 * Which `PageShell` layout the household shell draws on a given surface.
 *
 * ⚠ **The wall tablet must never get the phone's column, and for four months it did.** The line
 * this replaces was `surface === 'desktop' ? 'desktop' : 'phone'`, which reads as a safe default and
 * is not one:
 *
 * - `contentWidths.phone` is `38rem`;
 * - `html[data-surface='kiosk']` moves the root font from 16 px to 20 px;
 * - so on the kiosk that column is **760 CSS px, at every viewport size**, while the type inside it
 *   is 25 % larger than the number was written for.
 *
 * The cap is expressed in `rem` and `rem` is precisely what the kiosk surface scales, so a bigger
 * display buys nothing at all: measured at 1920×1080, the calendar and meal week grids broke
 * identically to a 1280×800 tablet. `desktop` escapes it only by accident — `72rem` at a 16 px root
 * is 1152 px with no scaling applied.
 *
 * That one expression is the root cause of both halves of the visual audit: seven-column grids
 * overlapping and clipping on `/house/calendar` and `/house/meals`, and the right-hand columns
 * falling off the parent tables. Several views nest a second `PageShell` inside this one, so the
 * kiosk gutter was being subtracted from 760 px twice.
 *
 * **The real gap was in `PageShell`, not here.** `contentWidths.kiosk` was already `'100%'` — the
 * right number all along. But selecting that width also selected `overflow-hidden`, because width
 * and scrolling were welded into one variant; and this shell cannot refuse to scroll, since a week
 * grid, a list of routine steps and a shopping list are each longer than one screen. Faced with
 * "full width but clipped at the bottom" or "scrolls but 760 px", both shells took the second. The
 * variant is split now: `'wall'` is the kiosk's width and gutters with scrolling, and `'kiosk'`
 * stays what it always was — the always-on board, which must never scroll because nobody standing
 * at a fridge discovers content below the fold.
 *
 * @param surface The device's persisted surface mode.
 * @returns The page layout to draw.
 */
export const houseShellVariantFor = (surface: SurfaceMode): PageShellVariant =>
    surface === 'kiosk' ? 'wall' : surface;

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

/**
 * The application's own root — the member's board.
 *
 * The one path in this file that is not a household screen, and it is written out as a literal
 * rather than imported from anywhere. `/` is drawn by `.frontend/App.tsx` directly and belongs to no
 * shell at all, so there is no constant to reach for; and decision D13 keeps the two shells'
 * routing tables independent, which is why `ParentHomePage` writes `/house/inbox` out by hand when
 * it crosses the other way. Same rule, same reason, opposite direction.
 */
export const boardPath = '/';

/**
 * A way between the household shell and the board, in one direction.
 *
 * Two of these exist — {@link houseEntranceFor} and {@link houseExitFor} — and they are the answer
 * to a defect rather than an ornament. For as long as this shell has existed, **nothing in the
 * application navigated a child into it.** `HouseShell` admitted her; `housePathTo` was called in
 * exactly two places, both inside `HouseShell.tsx`; and the single edge into `/house/*` from
 * anywhere else was a row on `/parent/home` that is built only when the inbox is not empty and sits
 * on a screen a child may not open. So the calendar, the meal week, the lists, the routines and her
 * own inbox — nine screens — were open to her on the server and unreachable from her tablet.
 *
 * ⚠ **D13 says the two shells are independent. It does not say a person cannot walk between them,
 * and reading the first as the second is how this survived.** What D13 forbids is shared code:
 * `parentPathTo` and `housePathTo` stay two functions, `resolveHouseAccess` never merges into
 * `resolveAccess`, and neither shell imports the other's constants. A door is not shared code. It
 * is one absolute literal, exactly what `ParentHomePage` already writes to reach `/house/inbox`,
 * and it leaves both routing tables ignorant of each other.
 */
export interface HouseDoorway {
    /**
     * The absolute path it leads to.
     *
     * ⚠ Absolute, for the reason on {@link housePathTo}, and doubly so here: a doorway is rendered
     * *outside* the shell it points at, so there is no mount path for a relative target to resolve
     * against even in principle. A bare `'house'` on the board would render `href="/house"` by luck
     * and `href="/progress/house"` from the progress screen.
     */
    readonly to: string;
    /**
     * Which word it carries.
     *
     * A bare key rather than a path into `strings`, the same way {@link HouseNavItem} carries one:
     * this module stays free of the string tree, and the component that draws the doorway resolves
     * it.
     */
    readonly labelKey: 'house' | 'board';
    /** The `Icon` name drawn beside the label. */
    readonly icon: 'house' | 'list';
}

/**
 * The way in, drawn on the surfaces the application owns itself.
 *
 * **Everybody signed in, and that is the whole rule** — which is the point, because the role that
 * was missing one was the child. It reads through {@link resolveHouseAccess} rather than testing
 * for a member, so a shell that ever starts refusing somebody stops advertising itself to them in
 * the same breath.
 *
 * ── Why it lands on the shell's root rather than on a screen ─────────────────────────────────────
 *
 * `houseRoot`, not `housePathTo(housePaths.today)`. The shell already decides where an unaddressed
 * arrival goes — {@link landingHouseScreenFor} — and one place deciding that is what stops the door
 * and the shell disagreeing after somebody reorders the pills. Decision D13 chose the agenda for
 * that job because it answers all three of the household's standing questions at once, and the
 * mitigation it names for the cost of a second front door is exactly this: one tap reaches the
 * screen that says what is happening today, and the pills carry the rest.
 *
 * @param member The signed-in member, or nothing when signed out.
 * @returns The doorway, or `undefined` when there is nobody to show it to.
 */
export const houseEntranceFor = (
    member: ShellMember | null | undefined
): HouseDoorway | undefined =>
    resolveHouseAccess(member) === 'allowed'
        ? { to: houseRoot, labelKey: 'house', icon: 'house' }
        : undefined;

/**
 * The way back out, drawn in the household shell's own pill row.
 *
 * A door with no handle on the inside is half a door. Every pill in this shell points at another
 * household screen and `DeviceSettingsButton` opens a sheet, so before this existed the only way
 * back to the board from `/house/anything` was the browser's back button — which a wall tablet in
 * kiosk mode does not necessarily draw, and which a seven-year-old is not owed as the answer.
 *
 * It is not an entry in {@link houseNavItems} and must not become one: `HouseScreen` is a segment
 * *under* `/house`, so `/` in that list would be a value `housePathTo` cannot form and every spec
 * asserting that the pills are the household's screens would start lying.
 *
 * @param member The signed-in member, or nothing when signed out.
 * @returns The doorway, or `undefined` when there is nobody to show it to.
 */
export const houseExitFor = (member: ShellMember | null | undefined): HouseDoorway | undefined =>
    resolveHouseAccess(member) === 'allowed'
        ? { to: boardPath, labelKey: 'board', icon: 'list' }
        : undefined;

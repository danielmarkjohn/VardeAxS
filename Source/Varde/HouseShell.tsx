import type { ReactNode } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom';

import type { Guid } from '@cratis/fundamentals';
import { DeviceSettingsButton, EmptyState, Icon, PageShell, cn } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { AgendaPage } from './Calendar/Agenda/AgendaPage';
import { EventDetailPage } from './Calendar/Events/Detail/EventDetailPage';
import { TomorrowPage } from './Calendar/Tomorrow/TomorrowPage';
import { tomorrowPath, tomorrowRouteSegment } from './Calendar/Tomorrow/tomorrowRoute';
import { UpcomingPage } from './Calendar/Upcoming/UpcomingPage';
import { CalendarWeekPage } from './Calendar/Week/CalendarWeekPage';
import {
    eventDetailRoute,
    houseExitFor,
    houseNavItemsFor,
    housePaths,
    housePathTo,
    houseShellVariantFor,
    inboxSettingsRoute,
    landingHouseScreenFor,
    listDetailRoute,
    resolveHouseAccess,
    type HouseNavItem,
    type HouseScreenRequirement,
} from './houseShellState';
import { useIdentity } from './Identity/IdentityContext';
import { MealWeekPage } from './Kitchen/Calendar/MealWeekPage';
import { UsuallyPage } from './Kitchen/Usually/UsuallyPage';
import { CountForMember } from './Notifications/Inbox/Inbox';
import { InboxPage } from './Notifications/Inbox/InboxPage';
import { NotificationSettingsPage } from './Notifications/Preferences/NotificationSettingsPage';
import { ListDetailPage } from './Planning/Lists/Detail/ListDetailPage';
import { ListsPage } from './Planning/Lists/Detail/ListsPage';
import { TaskBoardPage } from './Planning/Tasks/Board/TaskBoardPage';
import { RoutineTodayPage } from './Routines/Today/RoutineTodayPage';
import type { ShellMember } from './appShellState';

export * from './houseShellState';

const navLinkClasses = (isActive: boolean): string =>
    cn(
        'relative inline-flex min-h-tap items-center gap-2 rounded-home-pill border-2 px-4',
        'text-home-body-s font-semibold no-underline',
        'transition-[background-color,border-color,color] duration-[var(--home-duration-fast)] ease-home-out',
        'home-focus-ring',
        isActive
            ? 'border-home-primary-500 bg-home-primary-50 text-home-primary-700'
            : 'border-home-border-default bg-home-surface text-home-text-secondary hover:bg-home-subtle'
    );

/**
 * What each pill is called.
 *
 * Read inside a render rather than at module scope: `strings` resolves against whichever language
 * is active at the moment it is touched, so a module constant would freeze every label in whatever
 * language the bundle happened to boot in.
 *
 * The labels come from five different locale modules, which is why `houseShellState` carries a
 * bare `labelKey` instead of a path into `strings` — each pill is named by the module whose screen
 * it opens, and that module's agent owns the word.
 */
const labelFor = (labelKey: HouseNavItem['labelKey']): string => {
    switch (labelKey) {
        case 'today':
            return strings.calendar.nav.today;
        case 'calendar':
            return strings.calendar.nav.calendar;
        case 'upcoming':
            return strings.calendar.nav.upcoming;
        case 'meals':
            return strings.kitchen.nav.meals;
        case 'usually':
            return strings.kitchen.nav.usually;
        case 'lists':
            return strings.planning.nav.lists;
        case 'tasks':
            return strings.planning.nav.tasks;
        case 'routines':
            return strings.routines.nav.routines;
        case 'inbox':
            return strings.notifications.nav.inbox;
    }
};

/**
 * How many notices are waiting, drawn on the Inbox pill.
 *
 * It lives on the shell rather than inside `InboxPage`, for the obvious reason: a badge whose whole
 * job is to make somebody open a screen cannot be rendered by that screen. `CountForMember` is a
 * query of its own rather than a read of `MemberInbox.unreadCount`, so the badge costs a number and
 * not a member's whole inbox on every navigation.
 *
 * Its own component so the query's hooks sit below every early return in {@link HouseShell} — the
 * shell refuses and waits before it draws a pill row, and a hook called above those branches would
 * change order between renders.
 *
 * ⚠ **Drawn in the primary accent, and never in a status tone.** It shipped in
 * `home-overdue-fill`, the orange `Icon.tsx` documents as escalation, and
 * `NEURODIVERGENCE.md` §4.7 rules that out by name: *"never a badge that escalates, never red,
 * never a count of days"*. The reasoning there is about the payout queue and it generalises to
 * every count this app puts in front of a person — a number that has been sitting there for three
 * weeks is an open loop, and colouring it as a failure makes the reader the mechanism that applies
 * pressure to somebody else.
 *
 * `home-primary-500` is the correct channel for a reason `tokens.css` states itself: the accent is
 * *"interactive chrome"*, chosen to sit far from every member hue and from all four status tones,
 * so *"the app is talking" never reads as "this is Emma's"*. A count of waiting notices is the app
 * talking. It is emphatically not `done`, `due`, `overdue` or `locked`, and picking any of those
 * four would be claiming a verdict the number does not carry.
 */
const InboxBadge = ({ memberId }: { memberId: Guid }) => {
    const [unread] = CountForMember.use({ memberId });
    const count = unread.data?.count ?? 0;

    if (count <= 0) return undefined;

    return (
        <span
            aria-label={format(strings.app.house.nav.unread, { count })}
            role='status'
            className={cn(
                'inline-flex min-w-6 items-center justify-center rounded-home-pill px-1.5',
                'bg-home-primary-500 text-home-caption font-bold text-home-primary-on'
            )}
        >
            {count}
        </span>
    );
};

/**
 * The refusal surface.
 *
 * One message, not three. The parent shell distinguishes "sign in", "this is not yours" and "ask
 * the administrator" because all three happen there; here the only thing that can go wrong is that
 * nobody is signed in, because there is no household screen that is not hers.
 */
const Refused = () => {
    const copy = strings.app.house.gate.signedOut;
    return (
        <EmptyState
            icon='lock'
            tone='locked'
            size='lg'
            headingLevel='h1'
            title={copy.title}
            description={copy.description}
        />
    );
};

/**
 * Where the skip link lands on every household screen.
 *
 * ⚠ **`id='content'` is a contract with the anchor in `.frontend/App.tsx`, and the string is
 * written out here rather than imported.** The link used to point at `<main>`, which opens above
 * this shell entirely — so activating it on `/house/today` put focus at a spot whose very next Tab
 * was the first pill in the row directly above it. It skipped nothing, on every screen that had
 * anything to skip.
 *
 * `AppShell` opens an identical region of its own, and the duplication is decision D13: the two
 * shells stay independent, which is why `housePathTo` and `parentPathTo` are two functions rather
 * than one. A shared wrapper would be the same coupling wearing a different hat. Exactly one shell
 * is mounted at a time, and this component appears three times in one shell but never twice in one
 * render, so the id is unique in the document — which matters, because `getElementById` answers with
 * the first in document order and a nested pair would silently resolve to the outer one.
 *
 * `tabIndex={-1}` is load-bearing. A `<div>` is not focusable, and a fragment link to a
 * non-focusable element moves only the sequential-focus starting point — invisible, inconsistent
 * between browsers, and discarded the moment anything else takes focus.
 *
 * The classes reproduce the column the routes used to sit directly in: `RoutineTodayView` and its
 * neighbours render a fragment, and their pieces were spaced by the `gap-5` on `PageShell`'s inner
 * column.
 */
const Content = ({ children }: { children: ReactNode }) => (
    <div id='content' tabIndex={-1} className='flex flex-col gap-5'>
        {children}
    </div>
);

/**
 * One routed screen, with its access gate in front of it.
 *
 * The gate is a usability boundary, never a security one: every query behind these screens carries
 * its own `Roles` on the server, so a forced URL yields an unauthorized result rather than somebody
 * else's data.
 */
const Screen = ({
    member,
    requires,
    children,
}: {
    member: ShellMember | null | undefined;
    requires: HouseScreenRequirement;
    children: ReactNode;
}) => (resolveHouseAccess(member, requires) === 'allowed' ? <>{children}</> : <Refused />);

/**
 * The household shell: the family's shared week, and the routes that reach it.
 *
 * Mounted as a DESCENDANT route — `<Route path='/house/*' element={<HouseShell />} />` — so the
 * paths declared here stay relative and neither half has to know the other's routing table. It must
 * sit inside an `<IdentityProvider>`, for the same reason `AppShell` does.
 *
 * ⚠ A second shell beside `AppShell` is decision D13, and the duplication is the decision. Folding
 * these nine routes into `/parent/*` would say that this week's dinners, the family calendar, the
 * shopping list and the morning routine are administration performed by parents upon a household —
 * and a route table is a statement about who the app belongs to, made to the person least able to
 * argue with it. A ten-year-old writing down her own football training is the shared calendar
 * working, and she cannot do that from a screen that refuses children by definition.
 *
 * The chrome is therefore NOT the parent chrome. Same pill geometry, because the density is right
 * and a household learns one shape rather than two, but the register is the child surfaces'.
 */
export const HouseShell = () => {
    const { surface } = useSurfaceMode();
    const { status, member } = useIdentity();
    const access = resolveHouseAccess(member);
    const landing = landingHouseScreenFor(member);
    const navItems = houseNavItemsFor(member);
    const exit = houseExitFor(member);

    // The wall tablet does NOT get the phone's column — see `houseShellVariantFor`, which is where
    // that decision and the four months it was wrong are written down.
    const variant = houseShellVariantFor(surface);

    // `/me` is still out. Saying "sign in first" here would flash a refusal at somebody who is
    // already signed in, every time the tablet wakes.
    if (status === 'checking') {
        return (
            <PageShell variant={variant}>
                <Content>
                    <EmptyState
                        icon='clock'
                        size='lg'
                        headingLevel='h1'
                        title={strings.common.checking}
                    />
                </Content>
            </PageShell>
        );
    }

    if (access !== 'allowed') {
        return (
            <PageShell variant={variant}>
                <Content>
                    <Refused />
                </Content>
            </PageShell>
        );
    }

    return (
        <PageShell variant={variant} contentClassName='gap-5'>
            {/* The chrome is one band, not two. A theme button and a two-button language switch
                used to sit in a row of their own ABOVE this one — three controls nobody touches
                twice a year, in front of the thing the person came for, on the surface that is on
                display in a kitchen all day. They are behind the gear now; the pills get the width
                back, which is most of why the row wrapped. */}
            <div className='flex items-center gap-3'>
                <nav
                    aria-label={strings.app.house.nav.label}
                    className='flex min-w-0 flex-1 flex-wrap items-center gap-2'
                >
                    {/* The way back to her own board, first in the row and drawn differently from
                        the eight pills beside it.

                        ⚠ A door with no handle on the inside is half a door, and this shell had no
                        handle at all: every pill points at another household screen and the gear
                        opens a sheet, so the only way out of `/house/anything` was the browser's
                        back button — which a wall tablet in kiosk mode does not necessarily draw,
                        and which is not an answer a seven-year-old is owed.

                        It is a `Link` rather than a `NavLink` because it can never be the active
                        route: `/` is not in this shell. `houseExitFor` supplies the destination as
                        one absolute literal, which is how a crossing between the two shells is
                        written here — see `ParentHomePage`, which reaches `/house/inbox` the same
                        way. D13 keeps their routing tables independent; it does not keep the people
                        using them in one room. */}
                    {exit && (
                        <Link
                            to={exit.to}
                            className={cn(
                                'inline-flex min-h-tap items-center gap-2 rounded-home-pill px-4',
                                'border-2 border-transparent text-home-body-s font-semibold',
                                'text-home-text-tertiary no-underline hover:bg-home-subtle',
                                'home-focus-ring'
                            )}
                        >
                            <Icon name='chevron-left' size={20} />
                            <span>{strings.app.nav.board}</span>
                        </Link>
                    )}

                    {navItems.map(item => (
                        <NavLink
                            key={item.path}
                            to={housePathTo(item.path)}
                            className={({ isActive }) => navLinkClasses(isActive)}
                        >
                            <Icon name={item.icon} size={20} />
                            <span>{labelFor(item.labelKey)}</span>
                            {item.path === housePaths.inbox && member && (
                                <InboxBadge memberId={member.memberId} />
                            )}
                        </NavLink>
                    ))}

                    {/* «I morgen» — what tomorrow is, read at bedtime.

                        ⚠ Hand-written rather than an entry in `houseNavItems`, and that is a
                        deviation with a reason and an expiry rather than a style. `houseShellState`
                        was being edited by another agent when this screen landed, so `housePaths`
                        could not take a `tomorrow` segment — and the spec in `for_houseShellState/`
                        that asserts the pill row *is* the household's screens therefore does not
                        cover this pill. `Calendar/Tomorrow/tomorrowRoute.ts` carries the four steps
                        that close it. Do not copy this shape for the next screen.

                        It sits directly after the generated row rather than beside Today because
                        the row already wraps on both surfaces and the first line belongs to the
                        screens a household opens daily. Tomorrow is opened once, in the evening.

                        `tomorrowPath` is absolute, for the reason `housePathTo` documents at
                        length: a bare `to='tomorrow'` inside a descendant `<Routes>` resolves
                        against the current location, so standing on `/house/today` it would render
                        `/house/today/tomorrow` and walk the URL into the catch-all. */}
                    <NavLink
                        to={tomorrowPath}
                        className={({ isActive }) => navLinkClasses(isActive)}
                    >
                        <Icon name='sun' size={20} />
                        <span>{strings.calendar.tomorrow.nav}</span>
                    </NavLink>
                </nav>

                <DeviceSettingsButton />
            </div>

            <Content>
                <Routes>
                    {/* ⚠ `housePathTo(landing)`, never the bare segment. This route said
                        `to={landing}` — a relative target inside a descendant `<Routes>`, which is
                        the one thing `housePathTo`'s own documentation and the catch-all twelve
                        lines below both refuse to do. It happened to resolve correctly, because the
                        index route matches at exactly `/house` and nowhere else, so `'today'`
                        resolved against `/house` and landed on `/house/today`.

                        It is corrected anyway, and the reason is worth stating: the door on the
                        child's board now points here, so this redirect went from a path nobody
                        travelled to the first thing that happens when a seven-year-old opens the
                        household. A relative target that is right by virtue of where it is mounted
                        is one refactor away from the two-hundred-segment URL this shell has already
                        produced once. */}
                    <Route
                        index
                        element={
                            landing ? <Navigate to={housePathTo(landing)} replace /> : <Refused />
                        }
                    />
                    <Route
                        path={housePaths.today}
                        element={
                            <Screen member={member} requires='member'>
                                <AgendaPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={housePaths.calendar}
                        element={
                            <Screen member={member} requires='member'>
                                <CalendarWeekPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={eventDetailRoute}
                        element={
                            <Screen member={member} requires='member'>
                                <EventDetailPage />
                            </Screen>
                        }
                    />
                    {/* What tomorrow is. `requires='member'` and never anything narrower: the
                        reader this screen was written for is the seven-year-old asking «hva skjer i
                        morgen?» at bedtime, and a tomorrow only the adults can open is a tomorrow
                        that answers nobody who needed asking. `HouseholdTomorrow.ForHousehold` is
                        `[Roles(Child, Parent, Administrator)]` to match. */}
                    <Route
                        path={tomorrowRouteSegment}
                        element={
                            <Screen member={member} requires='member'>
                                <TomorrowPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={housePaths.upcoming}
                        element={
                            <Screen member={member} requires='member'>
                                <UpcomingPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={housePaths.meals}
                        element={
                            <Screen member={member} requires='member'>
                                <MealWeekPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={housePaths.usually}
                        element={
                            <Screen member={member} requires='member'>
                                <UsuallyPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={housePaths.lists}
                        element={
                            <Screen member={member} requires='member'>
                                <ListsPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={listDetailRoute}
                        element={
                            <Screen member={member} requires='member'>
                                <ListDetailPage />
                            </Screen>
                        }
                    />
                    {/* The household's undone work, open to everybody.

                        ⚠ `Add`, `Complete` and `Reopen` are all
                        `[Roles(Child, Parent, Administrator)]` and each one argues for it in its own
                        remarks — `Add.cs`: *"A child who writes «fikse sykkelen min» has done the
                        household a favour, and the cost of a line nobody wanted is that somebody
                        drops it."* `/parent/tasks` was the only screen, so she could do none of the
                        three. This page needed no change: `canManage` already wraps Drop and
                        Reassign, the two commands that really are Parent-only. Gating the route was
                        the mistake, exactly as it was for the notification settings above. */}
                    <Route
                        path={housePaths.tasks}
                        element={
                            <Screen member={member} requires='member'>
                                <TaskBoardPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={housePaths.routines}
                        element={
                            <Screen member={member} requires='member'>
                                <RoutineTodayPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={housePaths.inbox}
                        element={
                            <Screen member={member} requires='member'>
                                <InboxPage />
                            </Screen>
                        }
                    />
                    {/* What the house tells you, reached from the inbox itself.

                        ⚠ `requires='member'`, and that is the fix rather than an oversight.
                        `Notifications/Preferences/Set` and its `ForMember` query are both
                        `[Roles(Child, Parent, Administrator)]`, and the only screen offering them was
                        `/parent/settings` — so a child could neither choose what her own inbox told
                        her nor read what it was currently set to. The page needed no change at all:
                        `mayChooseQuietHours` already hides the one parent-only control on it, which
                        is the Kitchen pattern. Gating the route was the mistake.

                        The parent shell keeps its own route to the same page. Quiet hours is a
                        household policy and a parent looking for it looks in the parent shell; this
                        is the same screen answering a different person's question, not a copy.

                        No back control: the pill row above is `NavLink` without `end`, so Inbox reads
                        as active on this route and tapping it returns. */}
                    <Route
                        path={inboxSettingsRoute}
                        element={
                            <Screen member={member} requires='member'>
                                <NotificationSettingsPage />
                            </Screen>
                        }
                    />

                    {/* A stale bookmark or a hand-typed path. Nobody in this house meets a 404. */}
                    <Route
                        path='*'
                        element={
                            landing ? <Navigate to={housePathTo(landing)} replace /> : <Refused />
                        }
                    />
                </Routes>
            </Content>
        </PageShell>
    );
};

import type { ReactNode } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';

import {
    DeviceSettingsButton,
    EmptyState,
    Icon,
    PageShell,
    cn,
    type PageShellVariant,
} from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import {
    landingScreenFor,
    navItemsFor,
    parentHelpingRoute,
    parentPathTo,
    parentPaths,
    parentShellVariantFor,
    resolveAccess,
    type ParentNavItem,
    type ScreenRequirement,
    type ShellMember,
} from './appShellState';
import { HelpingBoardPage } from './Chores/Board/HelpingBoardPage';
import { ChoresPage } from './Chores/Catalog/ChoresPage';
import { HouseholdPage } from './Household/Members/HouseholdPage';
import { PeriodsPage } from './Household/Periods/Register/PeriodsPage';
import type { CurrentMember } from './Identity/identityApi';
import { useIdentity } from './Identity/IdentityContext';
import { MealPlannerPage } from './Kitchen/Planner/MealPlannerPage';
import { CountForMember } from './Notifications/Inbox/Inbox';
import { NotificationSettingsPage } from './Notifications/Preferences/NotificationSettingsPage';
import { ParentHomePage } from './ParentHomePage';
import { TaskBoardPage } from './Planning/Tasks/Board/TaskBoardPage';
import { FamilyPage } from './Progression/Profile/FamilyPage';
import { RewardsPage } from './Rewards/Catalog/RewardsPage';
import { PayoutQueuePage } from './Rewards/Queue/PayoutQueuePage';
import { RoutineCatalogPage } from './Routines/Catalog/RoutineCatalogPage';
import { UpkeepPage } from './Upkeep/Rounds/UpkeepPage';

export * from './appShellState';

const navLinkClasses = (isActive: boolean): string =>
    cn(
        'inline-flex min-h-tap items-center gap-2 rounded-home-pill border-2 px-4',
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
 * Read inside a render rather than at module scope: `strings` resolves against whichever language is
 * active at the moment it is touched, so a module constant would freeze every label in whatever
 * language the bundle happened to boot in.
 *
 * Most of the labels are the parent module's own words. `home` and `periods` are not, because
 * neither is part of the chore-and-reward economy those strings were written for — both are named by
 * the module whose screen they open, which is the same rule `HouseShell.labelFor` follows for every
 * one of its pills.
 */
const labelFor = (labelKey: ParentNavItem['labelKey']): string => {
    if (labelKey === 'home') return strings.household.home.nav;
    if (labelKey === 'periods') return strings.household.periods.title;
    if (labelKey === 'upkeep') return strings.upkeep.nav.upkeep;
    return strings.parent.nav[labelKey];
};

/**
 * How many notices are waiting, drawn on the Home pill.
 *
 * ⚠ **This is the frontend obligation decision D15 created, and until now it was met in one shell
 * only.** D15 traded push notifications away — nothing in this application ever arrives uninvited —
 * on the explicit promise that *"the unread count has to appear on a surface a parent already
 * opens, rather than only on the inbox itself"*. `HouseShell` has carried that badge on its Inbox
 * pill since D13; a parent who opened `/parent/payouts` to settle money could not tell that anything
 * was waiting at all. The badge belongs on this shell as well, and the home is the pill that carries
 * it because the home is where the count is explained.
 *
 * A second, near-identical badge rather than one shared component, deliberately: D13 keeps the two
 * shells independent so parallel work on either does not collide in the other, and the duplication is
 * the decision rather than an oversight. `CountForMember` is a query of its own rather than a read of
 * `MemberInbox.unreadCount`, so the badge costs a number and not a whole inbox on every navigation.
 *
 * ⚠ **It takes the count as a prop and must not query for it.** `HouseShell`'s badge runs the query
 * itself, and copying that here was wrong for a reason only a browser could show: the parent home
 * renders the same count as a row, so `/parent/home` had **two** `CountForMember` consumers mounted
 * at once — and Arc gives the data to one of them. Measured: the row said "28 notices are waiting"
 * while the badge silently vanished from the DOM. Which consumer wins is not something this code
 * gets to choose, so the version where the *row* loses is the same bug with the information missing
 * instead of duplicated. {@link SignedInShell} runs the query once and hands the number to both,
 * which also settles it the way `NOTIFICATIONS.md` asks: one number, so the badge and the sentence
 * beside it can never disagree.
 *
 * ⚠ **Drawn in the primary accent, and never in a status tone.** `NEURODIVERGENCE.md` §4.7 rules out
 * escalation by name — *"never a badge that escalates, never red, never a count of days"* — and
 * `tokens.css` states why the accent is the right channel: it is *"interactive chrome"*, chosen to sit
 * far from every member hue and all four status tones, so *"the app is talking" never reads as "this
 * is Emma's"*. A count of waiting notices is the app talking, and it is emphatically not `done`,
 * `due`, `overdue` or `locked`.
 */
const InboxBadge = ({ count }: { count: number }) => {
    if (count <= 0) return undefined;

    return (
        <span
            aria-label={format(strings.household.home.unreadBadge, { count })}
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
 * Three distinct messages rather than one, because "sign in", "this is not yours" and "ask the
 * administrator" are three different situations for the person holding the device — and telling a
 * signed-in parent to sign in is the kind of dead end nobody reports because it looks like a bug in
 * their own memory.
 */
const Refused = ({ reason }: { reason: 'signed-out' | 'not-allowed' | 'administrator-only' }) => {
    const gate = strings.parent.gate;
    const copy =
        reason === 'signed-out'
            ? gate.signedOut
            : reason === 'not-allowed'
              ? gate.notAllowed
              : gate.administratorOnly;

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
 * Where the skip link lands on every parent screen.
 *
 * ⚠ **`id='content'` is a contract with the anchor in `.frontend/App.tsx`, and the string is
 * written out here rather than imported.** The link used to point at `<main>`, which opens above
 * this shell entirely — so activating it on `/parent/chores` put focus at a spot whose very next Tab
 * was the first pill in the row directly above it. It skipped nothing, on every screen that had
 * anything to skip.
 *
 * `HouseShell` opens an identical region of its own, and the duplication is decision D13: the two
 * shells stay independent, which is why `parentPathTo` and `housePathTo` are two functions rather
 * than one. A shared wrapper would be the same coupling wearing a different hat. Exactly one shell
 * is mounted at a time, and this component appears three times in one shell but never twice in one
 * render, so the id is unique in the document — which matters, because `getElementById` answers with
 * the first in document order and a nested pair would silently resolve to the outer one.
 *
 * `tabIndex={-1}` is load-bearing. A `<div>` is not focusable, and a fragment link to a
 * non-focusable element moves only the sequential-focus starting point — invisible, inconsistent
 * between browsers, and discarded the moment anything else takes focus.
 *
 * The classes reproduce the column the routes used to sit directly in: several screens render a
 * fragment, and their pieces were spaced by the `gap-5` on `PageShell`'s inner column.
 */
const Content = ({ children }: { children: ReactNode }) => (
    <div id='content' tabIndex={-1} className='flex flex-col gap-5'>
        {children}
    </div>
);

/**
 * One routed screen, with its role gate in front of it.
 *
 * The gate is a usability boundary, never a security one: every query and command behind these
 * screens carries `Roles` on the server, so a forced URL yields an unauthorized result rather than
 * somebody else's ledger. What this stops is a child wandering into a screen written in an adult
 * register and finding it broken.
 */
const Screen = ({
    member,
    requires,
    children,
}: {
    member: ShellMember | null | undefined;
    requires: ScreenRequirement;
    children: ReactNode;
}) => {
    const access = resolveAccess(member, requires);
    return access === 'allowed' ? <>{children}</> : <Refused reason={access} />;
};

/**
 * The parent shell: navigation between the parent screens, plus the routes themselves.
 *
 * Mounted as a DESCENDANT route — `<Route path='/parent/*' element={<AppShell />} />` — so the paths
 * declared here stay relative and the child surfaces keep their own routing table without either
 * half having to know about the other. It must sit inside an `<IdentityProvider>`; who is signed in
 * comes from that context rather than from a prop, so there is one answer to "who is this" in the
 * app and no chance of the two halves disagreeing.
 *
 * The chrome is deliberately dense: uppercase captions, 44 px targets, a table on a desktop. This
 * is the one part of Varde allowed to look like admin software (UX.md §2.3), and it is allowed to
 * precisely so the child surfaces never have to.
 */
export const AppShell = () => {
    const { surface } = useSurfaceMode();
    const { status, member } = useIdentity();
    const access = resolveAccess(member);

    // The kiosk variant does not scroll by design, which is the wrong shape for an admin table —
    // but the phone's column is 760 px on a wall tablet, which is what clipped the tables. See
    // `parentShellVariantFor`.
    const variant = parentShellVariantFor(surface);

    // `/me` is still out. Saying "sign in first" here would flash a refusal at a parent who is
    // already signed in, every time the tablet wakes — the same flicker the identity context's
    // `'checking'` state exists to prevent on the child surfaces.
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

    if (access !== 'allowed' || !member) {
        return (
            <PageShell variant={variant}>
                <Content>
                    <Refused reason={access === 'allowed' ? 'signed-out' : access} />
                </Content>
            </PageShell>
        );
    }

    return <SignedInShell member={member} variant={variant} />;
};

/**
 * The shell as a signed-in parent sees it: the pill row, the badge, and the routes.
 *
 * Split out of {@link AppShell} so that the one query this chrome runs sits **below** the shell's
 * two early returns. `CountForMember` is keyed on the member, and a hook above a branch that can
 * return without reaching it changes hook order between renders.
 *
 * ⚠ The count is read **once, here**, and handed to both the badge and the home. Two components
 * calling `CountForMember.use` on one page leaves one of them with the default value — see
 * {@link InboxBadge}.
 */
const SignedInShell = ({ member, variant }: { member: CurrentMember; variant: PageShellVariant }) => {
    const [unread, refreshUnread] = CountForMember.use({ memberId: member.memberId });

    /*
     * ⚠ **`?? 0` on a query that has not answered is a claim, not a placeholder**, and this one is
     * read by the parent home as *"no notices are waiting"*. `UnreadNotifications`'s generated
     * default is `{}`, and Arc leaves a query that failed at the transport reporting
     * `isPerforming: true` for ever (`queryReachState.ts`) — so a dropped LAN turns 42 waiting
     * notices into a row that is simply not drawn, on a screen whose entire subject is what is still
     * open. Measured in a browser with only this route blocked: the money row drew normally, the
     * «Venter i innboksen» row and this badge both vanished, and nothing anywhere said why.
     *
     * The zero stays — the badge must not render `undefined` — but whether it was *answered* travels
     * beside it, so the home can tell an empty inbox from an inbox nobody could ask about.
     */
    const unreadCount = unread.data?.count ?? 0;
    const unreadHasAnswered = !unread.isPerforming;

    const landing = landingScreenFor(member);
    const navItems = navItemsFor(member);

    return (
        <PageShell variant={variant} contentClassName='gap-5'>
            {/* Same band as the household shell, and the same reason. The two shells are separate
                by decision D13, but a household learns one shape: nav on the left, the device's own
                settings behind one gear on the right. Whatever else differs between them, the
                chrome must not. */}
            <div className='flex items-center gap-3'>
                <nav
                    aria-label={strings.parent.nav.label}
                    className='flex min-w-0 flex-1 flex-wrap items-center gap-2'
                >
                    {navItems.map(item => (
                        // ⚠ `parentPathTo`, never a bare segment. A relative `to` here resolves
                        // against the current location rather than the shell's mount path, which
                        // sent every pill to `/parent/<wherever-you-are>/<screen>`. The reasoning,
                        // and what it looked like in a browser, is on `parentPathTo`.
                        <NavLink
                            key={item.path}
                            to={parentPathTo(item.path)}
                            className={({ isActive }) => navLinkClasses(isActive)}
                        >
                            <Icon name={item.icon} size={20} />
                            <span>{labelFor(item.labelKey)}</span>
                            {item.path === parentPaths.home && <InboxBadge count={unreadCount} />}
                        </NavLink>
                    ))}
                </nav>

                <DeviceSettingsButton />
            </div>

            <Content>
                <Routes>
                    <Route
                        index
                        element={
                            landing ? (
                                <Navigate to={parentPathTo(landing)} replace />
                            ) : (
                                <Refused reason='not-allowed' />
                            )
                        }
                    />
                    {/* The landing. It composes three queries that belong to three other slices and
                        owns none of them — see `parentHomeState.ts` for the one rule that governs what
                        may appear on it. */}
                    <Route
                        path={parentPaths.home}
                        element={
                            <Screen member={member} requires='parent'>
                                <ParentHomePage
                                    memberId={member.memberId}
                                    unreadCount={unreadCount}
                                    unreadHasAnswered={unreadHasAnswered}
                                    onRefreshUnread={() =>
                                        void refreshUnread({ memberId: member.memberId })
                                    }
                                />
                            </Screen>
                        }
                    />
                    <Route
                        path={parentPaths.payouts}
                        element={
                            <Screen member={member} requires='parent'>
                                <PayoutQueuePage />
                            </Screen>
                        }
                    />
                    <Route
                        path={parentPaths.chores}
                        element={
                            <Screen member={member} requires='parent'>
                                <ChoresPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={parentPaths.rewards}
                        element={
                            <Screen member={member} requires='parent'>
                                <RewardsPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={parentPaths.family}
                        element={
                            <Screen member={member} requires='parent'>
                                <FamilyPage />
                            </Screen>
                        }
                    />
                    {/* Helping with one member's board — the second caller of `Chores/Decline` and
                        `Chores/Complete`, which both admit `session.Is(memberId) || session.IsParent`
                        and had a screen for the first shape only. It carries no pill and never will:
                        it names a person, so it is reached by tapping her on the family screen above,
                        and a landing screen for it would be the children's dashboard this app
                        refuses. `HelpingBoardPage` explains what it may and may not draw. */}
                    <Route
                        path={parentHelpingRoute}
                        element={
                            <Screen member={member} requires='parent'>
                                <HelpingBoardPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={parentPaths.household}
                        element={
                            <Screen member={member} requires='administrator'>
                                <HouseholdPage />
                            </Screen>
                        }
                    />
                    {/* ⚠ `'parent'`, and that one word is the whole fix. `Periods/Declare` and
                        `Withdraw` are `[Roles(Parent, Administrator)]`; the only screen offering
                        them was the administrator-only household setup above, so a Parent who is not
                        the Administrator could not say the house was away. The panel is unchanged —
                        it owns its own query and commands — and `PeriodsPage` explains why this is a
                        second screen rather than a wider door. */}
                    <Route
                        path={parentPaths.periods}
                        element={
                            <Screen member={member} requires='parent'>
                                <PeriodsPage />
                            </Screen>
                        }
                    />

                    {/* The four authoring screens. Their member-facing counterparts are not here —
                        they mount on `HouseShell` at `/house/*`, which admits a child. See D13. */}
                    <Route
                        path={parentPaths.tasks}
                        element={
                            <Screen member={member} requires='parent'>
                                <TaskBoardPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={parentPaths.kitchen}
                        element={
                            <Screen member={member} requires='parent'>
                                <MealPlannerPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={parentPaths.routineplans}
                        element={
                            <Screen member={member} requires='parent'>
                                <RoutineCatalogPage />
                            </Screen>
                        }
                    />
                    {/* Upkeep has no member-facing counterpart, and that is deliberate rather than
                        pending: it is on nobody's board, pays nothing and gives no experience, so a
                        child tick would be a worse offer than no offer. Every command in the module
                        is parent-and-administrator to match. */}
                    <Route
                        path={parentPaths.upkeep}
                        element={
                            <Screen member={member} requires='parent'>
                                <UpkeepPage />
                            </Screen>
                        }
                    />
                    <Route
                        path={parentPaths.settings}
                        element={
                            <Screen member={member} requires='parent'>
                                <NotificationSettingsPage />
                            </Screen>
                        }
                    />

                    {/* A stale bookmark or a hand-typed path. ⚠ The redirect is absolute for the same
                        reason the pills are: a relative one resolves against the location that did not
                        match, so every pass through here appended another segment and the catch-all
                        redirected to itself until the router gave up. */}
                    <Route
                        path='*'
                        element={
                            landing ? (
                                <Navigate to={parentPathTo(landing)} replace />
                            ) : (
                                <Refused reason='not-allowed' />
                            )
                        }
                    />
                </Routes>
            </Content>
        </PageShell>
    );
};

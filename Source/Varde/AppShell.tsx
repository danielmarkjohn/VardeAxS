import type { ReactNode } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';

import { Button, EmptyState, Icon, LanguageToggle, PageShell, cn } from 'Components';
import { useSurfaceMode, useTheme } from 'DesignSystem';
import strings from 'Strings';

import {
    landingScreenFor,
    navItemsFor,
    parentPaths,
    resolveAccess,
    type ScreenRequirement,
    type ShellMember,
} from './appShellState';
import { ChoresPage } from './Chores/Catalog/ChoresPage';
import { HouseholdPage } from './Household/Members/HouseholdPage';
import { useIdentity } from './Identity/IdentityContext';
import { MealPlannerPage } from './Kitchen/Planner/MealPlannerPage';
import { NotificationSettingsPage } from './Notifications/Preferences/NotificationSettingsPage';
import { TaskBoardPage } from './Planning/Tasks/Board/TaskBoardPage';
import { FamilyPage } from './Progression/Profile/FamilyPage';
import { RewardsPage } from './Rewards/Catalog/RewardsPage';
import { PayoutQueuePage } from './Rewards/Queue/PayoutQueuePage';
import { RoutineCatalogPage } from './Routines/Catalog/RoutineCatalogPage';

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
            title={copy.title}
            description={copy.description}
        />
    );
};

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
    const { theme, toggleTheme } = useTheme();
    const { surface } = useSurfaceMode();
    const { status, member } = useIdentity();
    const access = resolveAccess(member);
    const landing = landingScreenFor(member);
    const navItems = navItemsFor(member);

    // The kiosk variant does not scroll by design, which is the wrong shape for an admin table. A
    // wall tablet opening a parent screen gets the phone layout rather than a clipped one.
    const variant = surface === 'desktop' ? 'desktop' : 'phone';

    // `/me` is still out. Saying "sign in first" here would flash a refusal at a parent who is
    // already signed in, every time the tablet wakes — the same flicker the identity context's
    // `'checking'` state exists to prevent on the child surfaces.
    if (status === 'checking') {
        return (
            <PageShell variant={variant}>
                <EmptyState icon='clock' size='lg' title={strings.common.checking} />
            </PageShell>
        );
    }

    if (access !== 'allowed') {
        return (
            <PageShell variant={variant}>
                <Refused reason={access} />
            </PageShell>
        );
    }

    return (
        <PageShell variant={variant} contentClassName='gap-5'>
            <nav
                aria-label={strings.parent.nav.label}
                className='flex flex-wrap items-center justify-between gap-3'
            >
                <div className='flex flex-wrap items-center gap-2'>
                    {navItems.map(item => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) => navLinkClasses(isActive)}
                        >
                            <Icon name={item.icon} size={20} />
                            <span>{strings.parent.nav[item.labelKey]}</span>
                        </NavLink>
                    ))}
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                    <Button
                        variant='ghost'
                        size='sm'
                        iconLeft={theme === 'dark' ? 'sun' : 'moon'}
                        onClick={toggleTheme}
                    >
                        {theme === 'dark' ? strings.app.theme.light : strings.app.theme.dark}
                    </Button>
                    <LanguageToggle hideLabel />
                </div>
            </nav>

            <Routes>
                <Route
                    index
                    element={landing ? <Navigate to={landing} replace /> : <Refused reason='not-allowed' />}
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
                <Route
                    path={parentPaths.household}
                    element={
                        <Screen member={member} requires='administrator'>
                            <HouseholdPage />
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
                <Route
                    path={parentPaths.settings}
                    element={
                        <Screen member={member} requires='parent'>
                            <NotificationSettingsPage />
                        </Screen>
                    }
                />

                <Route
                    path='*'
                    element={landing ? <Navigate to={landing} replace /> : <Refused reason='not-allowed' />}
                />
            </Routes>
        </PageShell>
    );
};

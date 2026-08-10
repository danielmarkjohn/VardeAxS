import { Arc } from '@cratis/arc.react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { EmptyState, PageShell } from 'Components';
import { HomeComponentsProvider, useAmbientState, useSurfaceMode } from 'DesignSystem';
import strings, { acceptLanguageHeader, getAcceptLanguage } from 'Strings';

import { AppShell } from '../AppShell';
import { BoardPage } from '../Chores/Board/BoardPage';
import { HouseShell } from '../HouseShell';
import { MemberPicker } from '../Household/Members/Listing/MemberPicker';
import { IdentityProvider, useIdentity, useIdleSignOut } from '../Identity/IdentityContext';
import { ProfilePage } from '../Progression/Profile/ProfilePage';
import { ShowcasePage } from '../Rewards/Showcase/ShowcasePage';

/**
 * What the app shows once it knows who is looking at it.
 *
 * Three states rather than two, and the third one is load-bearing: while `/api/identity/me` is in
 * flight, nothing renders but a wait. A wall tablet is signed in permanently — the cookie slides for
 * thirty days — so painting the member picker during that round trip would flash the sign-in screen
 * at a child who is already signed in, every single time the tablet wakes. And she would tap it,
 * because it is the screen she has been taught to tap.
 *
 * The two kiosk-only behaviours are wired here rather than inside a screen because both outlive any
 * one screen: the ambient dimming is a burn-in measure that must keep running while she navigates
 * between board, progress and prizes, and the idle sign-out has to fire from wherever she happened
 * to leave the tablet.
 */
const Shell = () => {
    const { status } = useIdentity();
    const { surface } = useSurfaceMode();

    useAmbientState({ enabled: surface === 'kiosk' });
    useIdleSignOut({ enabled: surface === 'kiosk' && status === 'signed-in' });

    return (
        <>
            {/* The board is a long column of chore cards; a keyboard or switch user has to be able
                to get past the household header in a single activation. */}
            <a className='home-skip-link' href='#main'>
                {strings.app.skipToBoard}
            </a>

            <main id='main' className='flex min-h-0 flex-1 flex-col'>
                {status === 'checking' ? (
                    <PageShell variant={surface}>
                        <EmptyState icon='clock' title={strings.app.loading} size='lg' />
                    </PageShell>
                ) : status === 'anonymous' ? (
                    <MemberPicker />
                ) : (
                    <Routes>
                        <Route path='/' element={<BoardPage />} />
                        <Route path='/progress' element={<ProfilePage />} />
                        <Route path='/rewards' element={<ShowcasePage />} />

                        {/* The parent surfaces mount as one descendant route so their paths stay
                            relative and neither half has to know the other's routing table. The
                            role gate lives inside `AppShell`, and it is a usability boundary only —
                            every query and command behind it carries its own `Roles` on the
                            server. */}
                        <Route path='/parent/*' element={<AppShell />} />

                        {/* The household's shared week — calendar, meals, lists, routines, inbox.
                            A second shell rather than four more segments of `/parent/*`, because
                            that door is the chore-and-reward economy in an adult register and
                            everything behind this one belongs to the whole family, seven-year-old
                            included. See decision D13; the duplication is the decision. */}
                        <Route path='/house/*' element={<HouseShell />} />

                        {/* A stale bookmark or a hand-typed path. A child must never meet a 404, so
                            everything unrecognised lands on her own board. */}
                        <Route path='*' element={<Navigate to='/' replace />} />
                    </Routes>
                )}
            </main>
        </>
    );
};

/**
 * Root component: the Arc client, the theming provider, the router and who is signed in.
 *
 * `httpHeadersCallback` is what keeps the two halves of the app speaking the same language. It is a
 * CALLBACK rather than a captured value on purpose — it is invoked per request, so flipping the
 * language toggle changes what the very next command sends without a reload, and the backend's
 * request-localization middleware resolves its validator messages from that header. Without it each
 * half would negotiate language on its own, which is how a page ends up rendering Norwegian chrome
 * around an English validation error with both halves individually "correct".
 *
 * The nesting order is not arbitrary. `IdentityProvider` sits inside `Arc` because the member picker
 * below it runs an Arc observable query, and inside `BrowserRouter` because the screens it gates
 * navigate between themselves.
 */
const App = () => (
    <Arc
        development={import.meta.env.MODE === 'development'}
        httpHeadersCallback={() => ({ [acceptLanguageHeader]: getAcceptLanguage() })}
    >
        <HomeComponentsProvider>
            <BrowserRouter>
                <IdentityProvider>
                    <Shell />
                </IdentityProvider>
            </BrowserRouter>
        </HomeComponentsProvider>
    </Arc>
);

export default App;

import { Arc } from '@cratis/arc.react';
import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { EmptyState, NoAnswerNotice, PageShell } from 'Components';
import { HomeComponentsProvider, useAmbientState, useSurfaceMode } from 'DesignSystem';
import strings, { acceptLanguageHeader, getAcceptLanguage } from 'Strings';

import { useDayRollover } from '../useDayRollover';
import { useHubReach } from '../useHubReach';

import { AppShell } from '../AppShell';
import { BoardPage } from '../Chores/Board/BoardPage';
import { HouseDoor } from '../HouseDoor';
import { HouseShell } from '../HouseShell';
import { MemberPicker } from '../Household/Members/Listing/MemberPicker';
import { MemberPresentationProvider } from '../Household/Members/Preferences/MemberPresentationContext';
import {
    IdentityProvider,
    useIdentity,
    useIdleSignOut,
    useSignedInMember,
} from '../Identity/IdentityContext';
import { ProfilePage } from '../Progression/Profile/ProfilePage';
import { ShowcasePage } from '../Rewards/Showcase/ShowcasePage';

/**
 * Where the skip link lands, and why it is not `<main>`.
 *
 * ⚠ **The skip target and the `<main>` landmark are two different elements, and welding them
 * together is the defect this constant exists to stop coming back.** `href='#main'` looks right and
 * skips nothing: `<main>` opens ABOVE the shell, the header and the navigation, so activating the
 * link on `/house/today` moved focus to a point from which the very next Tab is the first nav pill —
 * exactly the row the link exists to jump past. It appeared to work only on the member picker, which
 * has no navigation, so there was nothing above the content for it to fail to skip.
 *
 * `<main>` stays where it is. It is the landmark for the application region and that region really
 * does start above the navigation; a landmark that began below its own nav would be the wrong
 * statement to a screen reader listing them. What moves is the *target*: the content region, opened
 * by whichever surface owns the chrome sitting above it.
 *
 * ⚠ **Three separate declarations, one per owner, and they are deliberately not one component.**
 * `AppShell` opens it below the parent pill row, `HouseShell` below the household pill row — D13
 * keeps the two shells independent, which is why `parentPathTo` and `housePathTo` are separate
 * functions rather than one, and a shared content wrapper would be the same coupling wearing a
 * different hat. The third is {@link SkipTarget} below, for the three surfaces this file draws
 * itself.
 *
 * That third one used to note that nothing sat above the content on those surfaces, so the link
 * skipped only itself. It does now: {@link ChildSurface} draws the household's front door above it,
 * which is chrome and is exactly what the link exists to pass. The identity check and the member
 * picker still have nothing above them and still use the bare target.
 *
 * Exactly one of the three is mounted at a time, so the id is unique in the document. Nesting two
 * would be the real hazard — `getElementById` answers with the first in document order, which would
 * silently be the outer one — and that is why this file wraps its own three routes individually
 * rather than wrapping the whole `<Routes>`.
 */
const contentId = 'content';

/**
 * The content region for the surfaces `App` draws directly: the identity check, the member picker,
 * and the child's own three screens.
 *
 * `tabIndex={-1}` is what makes the jump real. A `<div>` is not focusable, and a fragment link to a
 * non-focusable element moves only the sequential-focus starting point — which is invisible, differs
 * between browsers, and is lost the moment anything else takes focus.
 *
 * The classes reproduce `<main>`'s own layout context exactly, because that is what this element is
 * standing in the middle of: `PageShell` on the kiosk claims `flex-1` against a `min-h-0` column,
 * and a plain wrapper here would let the board grow past the viewport it must never scroll.
 */
const SkipTarget = ({ children }: { children: ReactNode }) => (
    <div id={contentId} tabIndex={-1} className='flex min-h-0 flex-1 flex-col'>
        {children}
    </div>
);

/**
 * Every screen there is, once somebody is signed in.
 *
 * Split out of {@link Shell} for one reason: `MemberPresentationProvider` needs a member id, and the
 * only honest way to have one is to be a component that cannot mount without it. `useSignedInMember`
 * throws rather than narrowing, which is the assertion — and putting the provider anywhere higher
 * would mean inventing a "whose settings" answer for the member picker, where there is nobody.
 *
 * ⚠ **This is where the per-member presentation layer enters the app, and it belongs here rather
 * than on any one screen.** `MemberPreferences` is read once above the router and reaches the
 * painting through `<html>` attributes, so a member's motion, celebration and palette are already
 * in force on whichever screen the tablet happened to wake on. Mounting it inside a screen would
 * make the app louder on every screen that had not thought about it, which is worse than not having
 * the setting: the member would have set it, seen it work once, and stopped trusting it.
 */
const SignedIn = ({ children }: { children: ReactNode }) => {
    const member = useSignedInMember();
    return (
        <MemberPresentationProvider memberId={member.memberId}>
            {children}
        </MemberPresentationProvider>
    );
};

/**
 * One of the child's own three screens, with the way into the household above it.
 *
 * ⚠ **`HouseDoor` sits OUTSIDE the skip target, and that ordering is the whole point of wrapping
 * rather than nesting.** The comment on {@link contentId} used to say that nothing sat above the
 * content on these three surfaces, so the link skipped only itself. That is no longer true: the door
 * is chrome, it is the first thing in the tab order on the board, and it is precisely what a
 * keyboard or switch user now wants to pass in one activation. Putting it inside would land the
 * reader above it and skip nothing, which is the same defect `href='#main'` produced one level up.
 *
 * Still one `SkipTarget` per route rather than one around the whole `<Routes>`, for the reason
 * already recorded: the two shells open a content region of their own and an outer one would nest
 * two elements carrying the same id.
 */
const ChildSurface = ({ children }: { children: ReactNode }) => (
    <>
        <HouseDoor />
        <SkipTarget>{children}</SkipTarget>
    </>
);

/**
 * What the house says when it has stopped saying anything.
 *
 * ⚠ **This is the only thing in the application that can see the live connection die**, and the
 * failure it covers is the quietest one there is. Every observable query rides a single shared SSE
 * hub; when that hub drops, the screens drawn from it keep showing what they last heard, for ever,
 * with nothing on them changed. Measured against a stopped server: the member picker showed the same
 * three faces at t+10 s, t+45 s and t+120 s with the clock above them ticking correctly. Measured
 * again with the hub blocked and the server *healthy* and a fourth member really added: still three
 * faces, no spinner, no error, permanent. See [`hubReachState`](../hubReachState.ts).
 *
 * ── Why it lives here and not on a screen ────────────────────────────────────────────────────────
 *
 * One connection, one counter, one moment at which every live screen dies together — so this is one
 * statement about the *house*, drawn in the same place whatever is underneath it, per the shape
 * [D3](../../../Planning/Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) asks for: it
 * says something about the building, never about a person. Inside `<main>` rather than above it so a
 * screen reader listing landmarks finds it where the content is, and first so it is in the same
 * place on the picker, the child's board and both shells.
 *
 * ── Why these words and not a whole screen ───────────────────────────────────────────────────────
 *
 * A notice, beside what is already drawn, because there **is** something already drawn and it is
 * still the best the household has — yesterday's meal plan is worth more than an error page. The
 * whole-page `NoAnswerScreen` is for the other failure, where nothing ever arrived, and the two must
 * not wear the same words: `stale` adds *«Det som står på skjermen kan være gammelt.»*, which is the
 * honest sentence for data that was true four minutes ago and is the one thing the cold-outage
 * screens must never say. That variant has existed since the day the notice was written and has
 * never rendered until now.
 *
 * The child's register, always, and for the reason `NoAnswerScreen` already gives: the shared line
 * says *hjemmeserveren*, and the person most likely to be standing in front of the wall tablet is
 * seven. A parent reading «Får ikke kontakt med huset» loses nothing.
 */
const HouseConnection = () => {
    const { reach, tryAgain } = useHubReach();
    const { surface } = useSurfaceMode();

    if (reach !== 'unreachable') return undefined;

    return (
        <div className='px-4 pt-3'>
            <NoAnswerNotice
                stale
                message={strings.common.noAnswer.child.line}
                onTryAgain={tryAgain}
                size={surface === 'kiosk' ? 'kiosk' : 'child'}
            />
        </div>
    );
};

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
            {/* Every screen here opens with chrome a keyboard or switch user should be able to pass
                in one activation — the household header on the board, a row of pills in either
                shell. Where it lands is {@link contentId}, and never `<main>`. */}
            <a className='home-skip-link' href={`#${contentId}`}>
                {strings.app.skipToContent}
            </a>

            <main id='main' className='flex min-h-0 flex-1 flex-col'>
                <HouseConnection />

                {status === 'checking' ? (
                    <SkipTarget>
                        <PageShell variant={surface}>
                            <EmptyState
                                icon='clock'
                                title={strings.app.loading}
                                size='lg'
                                headingLevel='h1'
                            />
                        </PageShell>
                    </SkipTarget>
                ) : status === 'anonymous' ? (
                    <SkipTarget>
                        <MemberPicker />
                    </SkipTarget>
                ) : (
                    <SignedIn>
                        <Routes>
                            {/* Wrapped one route at a time rather than around the whole `<Routes>`: the
                                two shells below open a content region of their own, and an outer one
                                would nest two elements carrying the same id. */}
                            <Route
                                path='/'
                                element={
                                    <ChildSurface>
                                        <BoardPage />
                                    </ChildSurface>
                                }
                            />
                            <Route
                                path='/progress'
                                element={
                                    <ChildSurface>
                                        <ProfilePage />
                                    </ChildSurface>
                                }
                            />
                            <Route
                                path='/rewards'
                                element={
                                    <ChildSurface>
                                        <ShowcasePage />
                                    </ChildSurface>
                                }
                            />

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
                    </SignedIn>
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
/** Remounts every routed query when the browser crosses or wakes into a new day. */
const DatedShell = () => {
    const day = useDayRollover();
    return <Shell key={day} />;
};

const App = () => (
    <Arc
        development={import.meta.env.MODE === 'development'}
        apiBasePath={import.meta.env.BASE_URL === '/' ? '' : import.meta.env.BASE_URL.replace(/\/$/, '')}
        httpHeadersCallback={() => ({ [acceptLanguageHeader]: getAcceptLanguage() })}
    >
        <HomeComponentsProvider>
            <BrowserRouter
                basename={import.meta.env.BASE_URL === '/' ? '/' : import.meta.env.BASE_URL.replace(/\/$/, '')}
            >
                <IdentityProvider>
                    <DatedShell />
                </IdentityProvider>
            </BrowserRouter>
        </HomeComponentsProvider>
    </Arc>
);

export default App;

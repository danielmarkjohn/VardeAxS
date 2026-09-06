import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { useNavigate } from 'react-router-dom';

import type { CommandResult } from '@cratis/arc/commands';
import { Button, EmptyState, PageShell } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { useQueryReach } from '../../useQueryReach';
import {
    capInForce,
    opensStepsByDefault,
} from '../../Household/Members/Preferences/boardShapingState';
import { hasResolved } from '../../Household/Members/Preferences/memberPreferencesState';
import { useMemberPresentation } from '../../Household/Members/Preferences/MemberPresentationContext';
import { useIdentity, useSignedInMember } from '../../Identity/IdentityContext';
import { ForMember as ProfileForMember } from '../../Progression/Profile/Profile';
import { hasLoaded } from '../../Progression/Profile/profileState';
import { Complete } from '../Complete/Complete';
import { Decline } from '../Decline/Decline';
import { ForMember as BoardForMember } from './Board';
import {
    boardDensityFor,
    boardGate,
    buildBoard,
    capBoard,
    type BoardCard,
    type BoardSignals,
} from './boardState';
import { BoardView } from './BoardView';

/**
 * Watches how much room the board's frame has, so `boardDensityFor` can decide what to draw in it.
 *
 * ⚠ **The measurement is here and the decision is not**, which is the split `react.md` asks for and
 * the reason this is worth a hook rather than an inline effect: *"a frame under 725 px cannot seat
 * the full furniture and a whole chore"* is a rule about the product, so it lives in `boardState`
 * where it is specced without a DOM. What is left here is the part that genuinely needs a browser.
 *
 * ⚠ **`useLayoutEffect`, and the first read is synchronous.** A `ResizeObserver` alone delivers its
 * first callback after paint, so the board would draw at the default density and correct itself a
 * frame later — a visible jump in the reward half every time the wall tablet loads. Reading
 * `clientHeight` once before paint costs one forced layout at mount and removes it.
 *
 * ⚠ **There is no feedback loop here, and it is worth knowing why rather than hoping.** What is
 * measured is the frame, whose height comes from the viewport through `PageShell`'s size
 * containment; what changes with density is only what is drawn *inside* it. A shorter header cannot
 * make the frame shorter, so the observer cannot chase its own tail.
 *
 * ⚠ **A callback ref, not a `useRef` with an empty dependency list, and the difference was a live
 * defect rather than a style preference.** This page renders the loading shell first and only
 * mounts the board once `boardGate` says so, so an effect that runs once at mount runs while the
 * frame does not exist yet: `current` is `null`, the measurement never happens, and the height stays
 * `undefined` for ever. The board then draws at the unmeasured default at **every** size, which is
 * `'compact'` — so the screen looks deliberately laid out, no gate fails, and the only symptom is a
 * wall tablet with 700 px of room drawing the furniture for one with 400. It was found by the
 * positive control: a 1024x1400 frame reported the compact header it can obviously afford not to.
 * A callback ref fires when the node arrives, whenever that is.
 */
const useFrameHeight = (): [
    (node: HTMLDivElement | null) => void,
    number | undefined,
] => {
    const [frame, setFrame] = useState<HTMLDivElement | null>(null);
    const [height, setHeight] = useState<number | undefined>(undefined);

    useLayoutEffect(() => {
        if (!frame) return undefined;

        setHeight(frame.clientHeight);
        const observer = new ResizeObserver((entries) => {
            const measured = entries[0]?.target.clientHeight;
            if (measured !== undefined) setHeight(measured);
        });
        observer.observe(frame);

        return () => observer.disconnect();
    }, [frame]);

    return [setFrame, height];
};

/*
 * ── The celebration clock ────────────────────────────────────────────────────────────────────────
 *
 * Straight out of UX.md → Motion. The numbers are here rather than in `tokens.css` because they are
 * a *sequence* rather than a duration — CSS owns how long each beat lasts, this owns when each one
 * starts, and the two have to be read together.
 */

/**
 * When the completed card re-orders under "Done today".
 *
 * The only layout motion in the whole sequence, and it happens after every interactive beat has
 * finished. Moving it any earlier would pull a tap target out from under a finger already
 * travelling towards the next chore.
 */
const settleAfterMs = 480;

/** How long the completed card keeps celebrating. Matches `--home-duration-linger`. */
const celebrationLingerMs = 1400;

/**
 * The earliest the level badge may flip after a tap.
 *
 * A level-up is deliberately the SECOND beat: the child has to see the cause before the effect, so
 * the badge waits for the completion it came from even when the server answers faster than that.
 */
const levelUpAfterMs = 620;

/** How long the "Level 7!" line stays before fading out. */
const levelUpLingerMs = 1400;

/**
 * What a rejected completion says.
 *
 * `commandProblemsOrFallback` is the house helper, used here with the exception list deliberately
 * EMPTY — which is the one place a child surface departs from the parent screens.
 *
 * A validator message is authored copy and arrives already localized ("You already did that one
 * today"), so it is shown verbatim and never rewritten. An exception message is not copy: it is
 * `Error during server call: TypeError: Failed to fetch`, and a seven-year-old reading a stack trace
 * is worse than no explanation at all. Everything that is not an authored rule therefore collapses
 * into one four-word sentence she can act on. The message is still never translated or reclassified
 * — it is simply not shown to the person who cannot use it.
 */
const failureMessage = <TResponse,>(
    result: CommandResult<TResponse>,
    fallback: string,
): string =>
    commandProblemsOrFallback(
        result.validationResults.map((rejection) => rejection.message),
        [],
        fallback,
    )[0];

/** Adds an id to one of the signal lists without duplicating it. */
const including = (ids: readonly string[] | undefined, id: string): string[] =>
    (ids ?? []).includes(id) ? [...(ids ?? [])] : [...(ids ?? []), id];

/** Removes an id from one of the signal lists. */
const excluding = (ids: readonly string[] | undefined, id: string): string[] =>
    (ids ?? []).filter((candidate) => candidate !== id);

/**
 * The child's daily board — the screen this whole application exists for.
 *
 * This container owns exactly three things: the two queries, the `Complete` command, and the clock
 * that stages the celebration. Everything it knows about *what a card is* comes from `boardState`,
 * and everything it knows about how to draw one comes from `BoardView`.
 *
 * Completion is optimistic in appearance and honest in fact. The card turns green on press, before
 * the command is sent, because that is the only feedback that has to be instant; but the entry
 * itself is never mutated, and a rejection puts the card back exactly where it was with a shake
 * rather than removing it. A chore that disappears and reappears is worse than one that never
 * moved.
 */
export const BoardPage = () => {
    const member = useSignedInMember();
    const { signOut } = useIdentity();
    const { surface } = useSurfaceMode();
    const [frameRef, frameHeight] = useFrameHeight();
    const navigate = useNavigate();

    const memberId = member.memberId;
    const [board, refreshBoard] = BoardForMember.use({ memberId });
    const [profile, refreshProfile] = ProfileForMember.use({ memberId });

    /*
     * ⚠ **Read from the provider; never call the query here.** Two components calling one generated
     * query class on the same page leave one of them holding the default value, and the default is
     * `{}` — a board that would then draw six cards to somebody who asked for one, or open the steps
     * of a member who turned them off. This screen did call `ForMember` itself, and the comment here
     * argued it was safe because the only other caller was on the profile screen. That stopped being
     * true the moment `MemberPresentationProvider` began reading the same query above the router to
     * paint the app: the second caller is now on *every* page, and which one loses is not ours to
     * choose. Two agents predicted this collision from opposite sides before it existed.
     *
     * `Steps` is already half-answered before it arrives: `Board.cs` never sends the steps at all
     * for `StepVisibility.Never`, so what is left for this screen is whether a card starts open.
     * `BoardCap` is answered entirely here — see `capBoard` for why that one has to be in the
     * browser when its neighbours are on the server.
     */
    const {
        preferences: shape,
        isLoading: shapeIsLoading,
        refresh: refreshShape,
    } = useMemberPresentation();
    const [complete] = Complete.use();

    /*
     * ⚠ The third element is `clear`, and it is not optional here. `useCommand` memoizes ONE
     * instance for the life of the screen, and `buildPayload` sends every declared property
     * whatever its dirty state — so a handler that skipped an assignment would quietly set aside
     * whichever chore was declined last, on a command the server cannot refuse. Clearing after
     * every round trip turns that silent wrong-chore append into a loud client-side
     * "choreId is required", because the generated descriptors mark both properties non-optional.
     */
    const [decline, , clearDecline] = Decline.use();

    const [signals, setSignals] = useState<BoardSignals>({});
    const [levellingUp, setLevellingUp] = useState(false);
    const [error, setError] = useState<string | undefined>(undefined);

    /*
     * Whether she has asked for the rest of the board on this visit.
     *
     * Screen state and nothing longer, exactly like a card's disclosure: a cap is a decision taken
     * in advance about how much of the day to look at, so the board she comes back to is the one she
     * asked for rather than the one she happened to unfold last time. Nothing is lost by it — the
     * control that unfolds it is always in the same place.
     */
    const [showingEverything, setShowingEverything] = useState(false);

    /*
     * `useQuery` hands back a fresh `perform` closure on every render, so it is held in a ref rather
     * than in a dependency array — otherwise the completion handler would be rebuilt on every
     * keystroke of the render loop it is supposed to be independent of.
     */
    const refresh = useRef({ board: refreshBoard, profile: refreshProfile });
    refresh.current = { board: refreshBoard, profile: refreshProfile };

    /** Every timer the celebration schedules, so none of them fires into an unmounted screen. */
    const timers = useRef<number[]>([]);
    const schedule = useCallback((action: () => void, delay: number) => {
        timers.current.push(window.setTimeout(action, delay));
    }, []);

    useEffect(
        () => () => {
            for (const timer of timers.current) window.clearTimeout(timer);
            timers.current = [];
        },
        [],
    );

    /** When the last completion was tapped, so the level-up can be staged relative to it. */
    const tappedAt = useRef(0);

    /** The level the header is currently showing. `undefined` until the first profile arrives. */
    const shownLevel = useRef<number | undefined>(undefined);

    const memberKey = memberId.toString();
    useEffect(() => {
        // A different member on the same tablet starts from nothing: her board has none of the
        // previous member's optimistic completions on it, and her level is not a level-up.
        setSignals({});
        setError(undefined);
        setLevellingUp(false);
        setShowingEverything(false);
        shownLevel.current = undefined;
    }, [memberKey]);

    const level = profile.data?.level;
    useEffect(() => {
        if (typeof level !== 'number') return;

        const previous = shownLevel.current;
        shownLevel.current = level;

        // The first profile establishes the baseline. Arriving at level 6 is not levelling up to it.
        if (previous === undefined || level <= previous) return;

        const delay = Math.max(0, levelUpAfterMs - (Date.now() - tappedAt.current));
        schedule(() => setLevellingUp(true), delay);
        schedule(() => setLevellingUp(false), delay + levelUpLingerMs);
    }, [level, schedule]);

    const onComplete = useCallback(
        async (card: BoardCard) => {
            setError(undefined);
            tappedAt.current = Date.now();

            // Beat one, immediately and optimistically: the disc turns green and the tick draws
            // itself. The card does NOT move — see `settleAfterMs`.
            setSignals((current) => ({
                ...current,
                celebrating: including(current.celebrating, card.id),
                failed: excluding(current.failed, card.id),
                busy: card.id,
            }));

            schedule(
                () =>
                    setSignals((current) => ({
                        ...current,
                        settled: including(current.settled, card.id),
                    })),
                settleAfterMs,
            );
            schedule(
                () =>
                    setSignals((current) => ({
                        ...current,
                        celebrating: excluding(current.celebrating, card.id),
                    })),
                celebrationLingerMs,
            );

            complete.choreId = card.entry.choreId;
            complete.memberId = memberId;
            const result = await complete.execute();

            setSignals((current) => ({
                ...current,
                busy: current.busy === card.id ? undefined : current.busy,
            }));

            if (!result.isSuccess) {
                setSignals((current) => ({
                    ...current,
                    settled: excluding(current.settled, card.id),
                    celebrating: excluding(current.celebrating, card.id),
                    failed: including(current.failed, card.id),
                }));
                setError(failureMessage(result, strings.chores.board.completionFailed));
                return;
            }

            // The board tells us the chore is done; the profile tells us what it was worth. Both
            // are refreshed together so the header and the cards can never disagree.
            await Promise.all([
                refresh.current.board({ memberId }),
                refresh.current.profile({ memberId }),
            ]);
        },
        [complete, memberId, schedule],
    );

    /*
     * ── «Ikke i dag» ─────────────────────────────────────────────────────────────────────────────
     *
     * The deliberate opposite of `onComplete` in every beat. No celebration, no timers, no staging,
     * no sound: the card is simply not there any more. An animation would make an event of it, and
     * the entire value of a decline is that it is unremarkable — a card that says «gjort» and
     * «ikke i dag» is a card offering two ordinary answers, and only one of them is a moment.
     *
     * Nothing is counted, nothing is announced, and the parent's surfaces are untouched. The one
     * thing the screen says afterwards is what the empty board already said: nothing is on the
     * board today, and it fills up again tomorrow.
     *
     * ⚠ There is no undo, and that is a decision rather than an omission — see
     * `Planning/Decisions/DECIDED-D10-a-decline-is-free.md`. Undoing would need a second event
     * ("brought back today") and a projection that reads it, which is a slice, not a button. Until
     * that exists a mis-tap costs the chore for the rest of the day: it leaves the board, and the
     * experience and kroner it would have paid today go with it. Tomorrow it is back, unchanged.
     * The weighting in `BoardView` is what stands in for the undo.
     */
    const onDecline = useCallback(
        async (card: BoardCard) => {
            setError(undefined);

            // The chore leaves the board on the tap, before the command is sent. See the
            // `setAside` signal for why waiting for the projection is the wrong trade here.
            setSignals((current) => ({
                ...current,
                setAside: including(current.setAside, card.id),
            }));

            decline.choreId = card.entry.choreId;
            decline.memberId = memberId;
            const result = await decline.execute();
            clearDecline();

            if (!result.isSuccess) {
                // The one place the card comes back. It is honest — the server never heard the
                // refusal, so pretending otherwise would leave her looking at a chore tomorrow
                // that she believes she already dealt with.
                setSignals((current) => ({
                    ...current,
                    setAside: excluding(current.setAside, card.id),
                }));
                setError(failureMessage(result, strings.chores.board.declineFailed));
                return;
            }

            // Only the board. A decline moves no experience, no money and no total, so there is
            // nothing on the profile that could have changed and nothing to refresh.
            await refresh.current.board({ memberId });
        },
        [clearDecline, decline, memberId],
    );

    const groups = useMemo(() => buildBoard(board.data, signals), [board.data, signals]);

    const drawn = useMemo(
        () => capBoard(groups, capInForce(shape?.boardCap), showingEverything),
        [groups, shape?.boardCap, showingEverything],
    );

    /*
     * ⚠ Drawn only once her own answers are in hand, and the condition is deliberately not
     * `hasResolved` alone. Waiting for a real record means a member who asked for one card never
     * sees six of them flash past first — which is the one member for whom that is expensive. But a
     * preferences query that came back refused would then hold the child's board on a loading state
     * for good, so a query that has stopped performing lets the board through on the defaults. A
     * board that is briefly wrong is recoverable; a board that never arrives is not.
     */
    const shapeSettled = hasResolved(shape) || !shapeIsLoading;

    /*
     * ── When the house stops answering ───────────────────────────────────────────────────────────
     *
     * ⚠ **The guard above is correct and was defeated one layer down.** `!shapeIsLoading` lets the
     * board through as soon as the preferences query stops performing — which covers a query that
     * came back refused and is closed for a query that never came back at all, because Arc's
     * `useQuery` swallows a transport failure and leaves `isPerforming` true for ever. The board's
     * own author predicted this failure and built the hatch; the library holds it shut. The
     * mechanism, the citations and why a deadline is the only instrument available are in
     * `queryReachState.ts`.
     *
     * All three of the screen's queries are watched through one expression, and `board.isPerforming`
     * is in it for a case worse than the stall: a REFRESH that fails leaves the last board on screen
     * with `isPerforming` stuck true, so the tablet shows a stale board that looks completely
     * current. That is the failure a child cannot see and would not think to doubt.
     */
    /*
     * ⚠ **The wait key, and why a *Try again* is useless without one.** Tapping the control below
     * re-performs three queries that are still out, so `waitingOnTheHouse` never goes false across
     * the tap — and without a key naming *which* wait this is, `useQueryReach` would still be
     * holding the first wait's elapsed time and would redraw the notice in the frame it was cleared.
     * The member belongs in the key for the same reason one layer along: the board's queries re-key
     * on her, so a switch mid-flight would hand the incoming child the outgoing one's clock.
     *
     * Every *Try again* on this screen was verified by tapping it **after** the outage lifted, which
     * is the one ordering in which the query answers and this path is never taken.
     */
    const waitingOnTheHouse =
        board.isPerforming || !hasLoaded(profile.data) || !shapeSettled;
    const [attempt, setAttempt] = useState(0);
    const reach = useQueryReach(waitingOnTheHouse, undefined, `${memberKey}:${attempt}`);

    /*
     * Whether the board query has ever come back for THIS member.
     *
     * ⚠ Nothing else can answer that question. `BoardEntry.ForMember`'s default value is `[]`, and a
     * query that has not answered, a query that failed, and a Saturday with nothing scheduled are
     * the same empty array — so an emptiness the screen has not earned the right to describe is
     * indistinguishable from one it has. `isPerforming` going false once is the only evidence that a
     * real answer arrived; see `mayClaimNothingToday`.
     *
     * A ref keyed on the member rather than state, so a member switch un-earns it without an effect
     * whose ordering against the query's own would decide whether the next child is told her board
     * is empty. It only ever moves one way within a member, and it is derived entirely from this
     * render's own values.
     */
    const answeredFor = useRef<string | undefined>(undefined);
    if (!board.isPerforming) answeredFor.current = memberKey;
    const boardHasAnswered = answeredFor.current === memberKey;

    /*
     * The recovery is a person tapping, and deliberately not a retry loop. A board that re-queries
     * on a timer looks identical whether it is working or not, which is how this defect got here;
     * one control, in one place, that either fills the screen or does not is legible from across a
     * kitchen. All three go together, because a board without a profile is a header of `undefined`.
     */
    const onTryAgain = useCallback(() => {
        setAttempt((previous) => previous + 1);
        void Promise.all([
            refresh.current.board({ memberId }),
            refresh.current.profile({ memberId }),
            refreshShape(),
        ]);
    }, [memberId, refreshShape]);

    const gate = boardGate({
        profileHasLoaded: hasLoaded(profile.data),
        shapeSettled,
        reach,
    });

    if (gate !== 'board') {
        return (
            <PageShell variant={surface}>
                {gate === 'waiting' ? (
                    <EmptyState
                        icon='clock'
                        title={strings.app.loading}
                        size='lg'
                        headingLevel='h1'
                    />
                ) : (
                    <EmptyState
                        icon='wifi-off'
                        title={strings.chores.board.noAnswer.title}
                        description={strings.chores.board.noAnswer.hint}
                        size='lg'
                        headingLevel='h1'
                        action={
                            <Button
                                variant='primary'
                                size={surface === 'kiosk' ? 'kiosk' : 'child'}
                                iconLeft='repeat'
                                onClick={onTryAgain}
                            >
                                {strings.common.tryAgain}
                            </Button>
                        }
                    />
                )}
            </PageShell>
        );
    }

    return (
        <BoardView
            profile={profile.data}
            groups={drawn.groups}
            hasMore={drawn.hasMore}
            onShowEverything={() => setShowingEverything(true)}
            guidanceOpensByDefault={opensStepsByDefault(shape?.steps)}
            surface={surface}
            density={boardDensityFor(frameHeight)}
            frameRef={frameRef}
            levellingUp={levellingUp}
            error={error}
            unreachable={reach === 'unreachable'}
            boardHasAnswered={boardHasAnswered}
            onTryAgain={onTryAgain}
            onComplete={(card) => void onComplete(card)}
            onDecline={(card) => void onDecline(card)}
            onOpenProfile={() => navigate('/progress')}
            onOpenRewards={() => navigate('/rewards')}
            onOpenParentScreens={() => navigate('/parent')}
            onSignOut={() => void signOut()}
        />
    );
};

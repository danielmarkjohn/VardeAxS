import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { CommandResult } from '@cratis/arc/commands';
import { Guid } from '@cratis/fundamentals';
import { EmptyState, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { useSignedInMember } from '../../Identity/IdentityContext';
import { useQueryReach } from '../../useQueryReach';
import { CompleteStep } from '../CompleteStep/CompleteStep';
import { Rehearse } from '../Rehearsal/Rehearsal';
import { SetAside } from '../SetAside/SetAside';
import { UndoStep } from '../UndoStep/UndoStep';
import { ForMember } from './Today';
import type { RoutineCard, RoutineSignals, RoutineStepCard } from './routineTodayState';
import {
    buildDay,
    excluding,
    including,
    mayClaimDayIsBare,
    routineDayGate,
} from './routineTodayState';
import { RoutineTodayView } from './RoutineTodayView';

/**
 * What a refused tick says.
 *
 * `commandProblemsOrFallback` with the exception list deliberately EMPTY, exactly as the chore board
 * does it, and for the same reason. A validator message is authored copy and arrives already
 * localized — "that one is already ticked today" — so it is shown verbatim and never rewritten. An
 * exception message is not copy: it is `Error during server call: TypeError: Failed to fetch`, and a
 * seven-year-old reading a stack trace is worse off than one reading nothing. Everything that is not
 * an authored rule collapses into one short sentence. The message is never translated or
 * reclassified; it is simply not shown to the person who cannot use it.
 */
const failureMessage = (result: CommandResult<unknown>): string =>
    commandProblemsOrFallback(
        result.validationResults.map((rejection) => rejection.message),
        [],
        strings.routines.today.failed,
    )[0];

/**
 * The routine runner — the screen a child meets while standing in a hallway.
 *
 * This container owns exactly three things: the `ForMember` query, the two commands, and which
 * routines currently have their whole plan open. Everything it knows about *which step is next* comes
 * from `routineTodayState`; everything it knows about how to draw one comes from `RoutineTodayView`.
 *
 * ── Why the ticks are optimistic ─────────────────────────────────────────────────────────────────
 *
 * `ForMember` is a snapshot query, so the server's answer is stale from the moment a step is ticked
 * until the refetch lands. The tick is therefore applied to a local signal set first and the query
 * re-performed afterwards. A step that stays sitting in front of her after she has tapped it invites
 * a second tap on something already done, and `CompleteStep` refusing it as "already done today" is
 * a refusal for a mistake the screen caused.
 *
 * A refusal rolls the signal back rather than leaving it, so the screen never keeps showing a tick
 * the server did not accept — and it always says something, because a control that stops responding
 * and explains nothing is the worst of the available outcomes.
 *
 * The commands want a `Guid` and the cards carry the id as a string, so the id is parsed back here
 * rather than smuggled through `routineTodayState` — the whole value of that module is that it can
 * be specified with plain object literals and no Arc runtime in the test process, and putting a
 * `Guid` in its types would end that. The string is `Guid.toString()`'s own canonical form, which is
 * exactly what `Guid.parse` reads.
 *
 * ── No timers ────────────────────────────────────────────────────────────────────────────────────
 *
 * Unlike the chore board, there is no celebration clock here and there must not be one. Nothing
 * cheers an individual tap, nothing counts down, and nothing on this screen starts by itself: a
 * routine hangs off an event in the day, and a prompt at a clock time is exactly what the anchors
 * exist to avoid.
 */
export const RoutineTodayPage = () => {
    const member = useSignedInMember();
    const { surface } = useSurfaceMode();

    const memberId = member.memberId;
    const [today, refreshToday] = ForMember.use({ memberId });
    const [completeStep] = CompleteStep.use();
    const [undoStep] = UndoStep.use();
    const [rehearse] = Rehearse.use();
    const [setAside] = SetAside.use();

    const [signals, setSignals] = useState<RoutineSignals>({});
    const [openPlans, setOpenPlans] = useState<readonly string[]>([]);
    const [rehearsing, setRehearsing] = useState<string | undefined>(undefined);
    const [settingAside, setSettingAside] = useState<string | undefined>(undefined);
    const [error, setError] = useState<string | undefined>(undefined);

    /*
     * `useQuery` hands back a fresh `perform` closure on every render, so it is held in a ref rather
     * than in a dependency array — otherwise the tick handler would be rebuilt on every render of
     * the loop it is supposed to be independent of.
     */
    const refresh = useRef(refreshToday);
    refresh.current = refreshToday;

    const memberKey = memberId.toString();
    useEffect(() => {
        // A different member on the same tablet starts from nothing: her day carries none of the
        // previous member's optimistic ticks, and none of her plans are open.
        setSignals({});
        setOpenPlans([]);
        setSettingAside(undefined);
        setError(undefined);
    }, [memberKey]);

    const onComplete = useCallback(
        async (routine: RoutineCard, step: RoutineStepCard) => {
            setError(undefined);
            setSignals((current) => ({
                ticked: including(current.ticked, step.id),
                unticked: excluding(current.unticked, step.id),
                busy: step.id,
            }));

            completeStep.memberId = memberId;
            completeStep.routineId = Guid.parse(routine.id);
            completeStep.stepId = Guid.parse(step.id);
            const result = await completeStep.execute();

            if (!result.isSuccess) {
                setSignals((current) => ({
                    ticked: excluding(current.ticked, step.id),
                    unticked: excluding(current.unticked, step.id),
                    busy: undefined,
                }));
                setError(failureMessage(result));
                return;
            }

            await refresh.current({ memberId });
            // Cleared only once the refetch has landed, so the step never flickers back to
            // not-done in the gap between the command answering and the new snapshot arriving.
            setSignals({});
        },
        [completeStep, memberId],
    );

    const onUndo = useCallback(
        async (routine: RoutineCard, step: RoutineStepCard) => {
            setError(undefined);
            setSignals((current) => ({
                ticked: excluding(current.ticked, step.id),
                unticked: including(current.unticked, step.id),
                busy: step.id,
            }));

            undoStep.memberId = memberId;
            undoStep.routineId = Guid.parse(routine.id);
            undoStep.stepId = Guid.parse(step.id);
            const result = await undoStep.execute();

            if (!result.isSuccess) {
                setSignals((current) => ({
                    ticked: excluding(current.ticked, step.id),
                    unticked: excluding(current.unticked, step.id),
                    busy: undefined,
                }));
                setError(failureMessage(result));
                return;
            }

            await refresh.current({ memberId });
            setSignals({});
        },
        [undoStep, memberId],
    );

    /*
     * Recording that the plan has been walked through out loud.
     *
     * ⚠ **The command was always open to her and only the parent's screen offered it.**
     * `Routines/Rehearsal` is `[Roles(Child, Parent, Administrator)]` and `RehearseValidator` admits
     * `session.Is(routine.BelongsTo) || session.IsParent`, so the owner of the plan may record it
     * about her own plan. `/parent/routineplans` was the only control, and she cannot open it.
     *
     * The audit flagged the two as disagreeing without diagnosing which side was wrong. The `roles`
     * array is right: `Rehearsal.cs` says the rehearser is *"the routine's owner rather than whoever
     * is holding the tablet"*, and that *"a parent tapping through it beside the child is the
     * expected case."* Both sentences describe two people standing at one screen — this one.
     *
     * No local signal and no optimistic flip. Rehearsing is not a step and does not belong in
     * `RoutineSignals`; it is a property the plan acquires once, so the refetch is what changes what
     * is drawn — and `HasBeenRehearsed` is already on `RoutineToday`, which is why this needed no
     * backend change at all.
     */
    const onRehearse = useCallback(
        async (routine: RoutineCard) => {
            setError(undefined);
            setRehearsing(routine.id);

            rehearse.routineId = Guid.parse(routine.id);
            const result = await rehearse.execute();

            setRehearsing(undefined);

            if (!result.isSuccess) {
                setError(failureMessage(result));
                return;
            }

            await refresh.current({ memberId });
        },
        [rehearse, memberId],
    );

    const onSetAside = useCallback(
        async (routine: RoutineCard) => {
            if (settingAside) return;

            setError(undefined);
            setSettingAside(routine.id);
            setAside.clear();
            setAside.memberId = memberId;
            setAside.routineId = Guid.parse(routine.id);
            const result = await setAside.execute();
            setSettingAside(undefined);

            if (!result.isSuccess) {
                setError(failureMessage(result));
                return;
            }

            await refresh.current({ memberId });
        },
        [memberId, setAside, settingAside],
    );

    const onTogglePlan = useCallback((routineId: string) => {
        setOpenPlans((current) =>
            current.includes(routineId)
                ? current.filter((candidate) => candidate !== routineId)
                : [...current, routineId],
        );
    }, []);

    const day = useMemo(() => buildDay(today.data, signals), [today.data, signals]);

    /*
     * ── When the house stops answering ───────────────────────────────────────────────────────────
     *
     * ⚠ **The comment below used to reason about the first fetch versus a refetch, and it was right
     * about everything except that the first fetch may never end.** Arc's `useQuery` swallows a
     * query's transport failure and leaves the result at `isSuccess: true, isPerforming: true` for
     * ever, with no timeout underneath it — so `today.isPerforming && today.data.length === 0` was a
     * permanent condition on a dropped LAN, and this screen sat on «Et øyeblikk …» with no error and
     * no control, in front of a seven-year-old standing in a hallway. The mechanism and the citations
     * are in `queryReachState.ts`; the deadline is the only instrument available.
     *
     * `today.isPerforming` alone is the waiting expression, and it covers the worse case as well as
     * the stall: a REFRESH that fails after a tick leaves the previous day on screen with
     * `isPerforming` stuck true, so the plan looks completely current and is not.
     */
    /*
     * ⚠ And the wait key is what makes the recovery below work *during* the outage rather than only
     * after it. The tap re-performs a query that is still out, so `isPerforming` never goes false
     * across it and the clock would still hold the wait she tapped to end — the notice returning in
     * the same frame. The member rides along for the switch-mid-flight case the ref below guards.
     */
    const [attempt, setAttempt] = useState(0);
    const reach = useQueryReach(today.isPerforming, undefined, `${memberKey}:${attempt}`);

    /*
     * Whether the day query has ever come back for THIS member.
     *
     * ⚠ Nothing else can answer that. `ForMember`'s default value is `[]`, so a query in flight, a
     * query that failed, and a Sunday with no routines are the same empty array — and only this can
     * tell the screen it has earned the right to call the day bare. A ref keyed on the member rather
     * than state, so a member switch un-earns it without an effect whose ordering against the query's
     * own would decide what the next child is told; it moves one way within a member and is derived
     * entirely from this render's own values. Copied deliberately from `BoardPage`, where the same
     * false claim was caught in a browser.
     */
    const answeredFor = useRef<string | undefined>(undefined);
    if (!today.isPerforming) answeredFor.current = memberKey;
    const hasAnswered = answeredFor.current === memberKey;

    /* One control, tapped by a person, and deliberately not a retry loop — a screen that re-queries
       on a timer looks identical whether it is working or not. */
    const onTryAgain = useCallback(() => {
        setAttempt((previous) => previous + 1);
        void refresh.current({ memberId });
    }, [memberId]);

    const gate = routineDayGate({
        hasAnswered,
        hasRoutines: day.routines.length > 0,
        unreachable: reach === 'unreachable',
    });

    // `HouseShell` supplies the page shell; these are only what goes inside it.
    if (gate === 'waiting') {
        return (
            <EmptyState
                icon='clock'
                title={strings.app.loading}
                size='lg'
                headingLevel='h1'
            />
        );
    }

    if (gate === 'noAnswer') {
        return <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />;
    }

    return (
        <RoutineTodayView
            routines={day.routines}
            /* ⚠ Never `day.isDayBare` on its own. An unanswered query and a quiet Sunday are the
               same empty array, and the difference between them is the difference between a screen
               that knows nothing and a screen telling a child she has nothing to do. */
            isDayBare={mayClaimDayIsBare(day.isDayBare, hasAnswered)}
            isDayFinished={day.isDayFinished}
            surface={surface}
            openPlans={openPlans}
            error={error}
            /* Drawn beside the day rather than instead of it: a stale plan is still the best guide
               the house has, and `stale` is the half that says so. */
            hasNoAnswer={reach === 'unreachable'}
            onTryAgain={onTryAgain}
            onComplete={(routine, step) => void onComplete(routine, step)}
            onUndo={(routine, step) => void onUndo(routine, step)}
            onTogglePlan={onTogglePlan}
            onRehearse={(routine) => void onRehearse(routine)}
            rehearsing={rehearsing}
            onSetAside={(routine) => void onSetAside(routine)}
            settingAside={settingAside}
        />
    );
};

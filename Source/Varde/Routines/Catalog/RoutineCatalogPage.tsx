import { useCallback, useContext, useMemo, useState } from 'react';

import { ArcContext } from '@cratis/arc.react';
import type { CommandResult } from '@cratis/arc/commands';
import { Guid } from '@cratis/fundamentals';
import { EmptyState, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { AllChores } from '../../Chores/Catalog/Catalog';
import { commandProblemsOrFallback } from '../../commandProblems';
import { activeMembers } from '../../Household/Members/householdPageState';
import { AllMembers } from '../../Household/Members/Listing/Listing';
import { useIdentity } from '../../Identity/IdentityContext';
import { useQueryReach } from '../../useQueryReach';
import { Rehearse } from '../Rehearsal/Rehearsal';
import { Retire } from '../Retire/Retire';
import { AllRoutines } from './Catalog';
import { buildCatalog, catalogGate, type RoutinePlan } from './routineCatalogState';
import { RoutineCatalogView } from './RoutineCatalogView';
import { RoutineEditor } from './RoutineEditor';

/**
 * Where routines and their steps are written.
 *
 * The authoring half of the module, on `/parent/routineplans`; walking a routine happens on
 * `/house/routines`, which anybody in the house can open. The three queries are observable, so
 * defining, retiring or rehearsing repaints off the change stream rather than off a refetch this
 * component has to remember to trigger — which is also why nothing here is optimistic.
 *
 * `AllRoutines` includes retired routines on purpose: this is the screen where a plan is edited, and
 * a plan taken out of the day still exists, still holds its steps, and still has everything ticked
 * against it. `RoutinesFor` — the live-only, mask-ignoring form — is the query for a screen that
 * wants one member's plans; the catalogue wants all of them.
 */
export const RoutineCatalogPage = () => {
    // Only for scoping a kept form draft to whoever is typing it.
    const { member } = useIdentity();
    const { surface } = useSurfaceMode();
    const { reconnectQueries } = useContext(ArcContext);
    const [routinesResult] = AllRoutines.use();
    const [membersResult] = AllMembers.use();
    const [choresResult] = AllChores.use();
    const [retire] = Retire.use();
    const [rehearse] = Rehearse.use();

    /** Which attempt at reaching the house this is; see {@link useQueryReach}'s wait key. */
    const [attempt, setAttempt] = useState(0);

    const [includeRetired, setIncludeRetired] = useState(false);
    const [editing, setEditing] = useState<RoutinePlan | undefined>(undefined);
    const [editorOpen, setEditorOpen] = useState(false);
    const [retiring, setRetiring] = useState<string | undefined>(undefined);
    const [rehearsing, setRehearsing] = useState<string | undefined>(undefined);
    const [problems, setProblems] = useState<string[]>([]);

    /*
     * Recomputed on every render rather than memoized, and deliberately so: the only thing today's
     * date decides is a factual "this one is in today's day" chip, and memoizing on a `Date` that is
     * a new object every render memoizes nothing while looking as though it does. A household writes
     * a handful of routines, not millions.
     *
     * Nothing here watches the clock either. A tablet left on overnight keeps yesterday's answer
     * until somebody touches the screen, which is a smaller problem than this module owning a timer.
     */
    const groups = buildCatalog(routinesResult.data, membersResult.data, {
        today: new Date(),
        includeRetired,
    });

    const chores = useMemo(
        () =>
            choresResult.data
                .filter((chore) => !chore.isRetired)
                .map((chore) => ({ id: chore.id.toString(), title: chore.title })),
        [choresResult.data],
    );

    const members = useMemo(
        () =>
            activeMembers(membersResult.data).map((member) => ({
                id: member.id.toString(),
                name: member.name,
                avatar: member.avatar,
            })),
        [membersResult.data],
    );

    const show = useCallback((result: CommandResult<unknown>): boolean => {
        if (result.isSuccess) {
            setProblems([]);
            return true;
        }
        setProblems(
            commandProblemsOrFallback(
                result.validationResults.map((rejection) => rejection.message),
                result.exceptionMessages,
                strings.routines.plan.failed,
            ),
        );
        return false;
    }, []);

    const onRetire = useCallback(
        async (routine: RoutinePlan) => {
            setRetiring(routine.id);
            retire.routineId = Guid.parse(routine.id);
            const result = await retire.execute();
            setRetiring(undefined);
            show(result);
        },
        [retire, show],
    );

    const onRehearse = useCallback(
        async (routine: RoutinePlan) => {
            setRehearsing(routine.id);
            rehearse.routineId = Guid.parse(routine.id);
            const result = await rehearse.execute();
            setRehearsing(undefined);
            show(result);
        },
        [rehearse, show],
    );

    const onNew = useCallback(() => {
        setEditing(undefined);
        setEditorOpen(true);
    }, []);

    const onEdit = useCallback((routine: RoutinePlan) => {
        setEditing(routine);
        setEditorOpen(true);
    }, []);

    /*
     * The routine being edited is re-read out of the live catalogue on every render rather than
     * held as a snapshot, so a step added inside the sheet reaches the list under it — the change
     * stream is what updates both.
     */
    const editingNow = editing
        ? (groups
              .flatMap((group) => group.routines)
              .find((candidate) => candidate.id === editing.id) ?? editing)
        : undefined;

    /*
     * ── When the house stops answering ───────────────────────────────────────────────────────────
     *
     * All three queries ride the same SSE hub, so a hub that is gone is gone for all of them — and
     * `buildCatalog` turns that silence into `[]`, which {@link isCatalogBare} then reports as a
     * catalogue holding nothing. Measured on this screen with the hub blocked: one «Ingen rutiner
     * ennå.» over a household with two real routines, and the member sections gone.
     *
     * ⚠ No latch is needed around `isPerforming` here, and only because these are observables:
     * `useObservableQuery` builds every delivered result with `isPerforming: false` and there is no
     * re-perform to raise it again, so the flag falls once and stays down. A snapshot query would
     * need `BoardPage`'s ref latch instead.
     */
    const isWaiting =
        routinesResult.isPerforming ||
        membersResult.isPerforming ||
        choresResult.isPerforming;
    const reach = useQueryReach(isWaiting, undefined, attempt);
    const hasAnswered = !isWaiting;

    /*
     * `reconnectQueries` is the only recovery an observable has — there is no re-perform to call.
     * `attempt` is what lets the deadline start again; without it the notice would redraw in the
     * frame it was tapped, because the subscription is still out and `isWaiting` never goes false.
     */
    const onTryAgain = useCallback(() => {
        setAttempt((count) => count + 1);
        reconnectQueries?.();
    }, [reconnectQueries]);

    const gate = catalogGate({
        hasAnswered,
        hasGroups: groups.length > 0,
        unreachable: reach === 'unreachable',
    });

    // `AppShell` supplies the page shell; these are only what goes inside it.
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
        <>
            <RoutineCatalogView
                groups={groups}
                includeRetired={includeRetired}
                retiring={retiring}
                rehearsing={rehearsing}
                problems={problems}
                onIncludeRetired={setIncludeRetired}
                onNew={onNew}
                onEdit={onEdit}
                onRetire={(routine) => void onRetire(routine)}
                onRehearse={(routine) => void onRehearse(routine)}
            />

            <RoutineEditor
                open={editorOpen}
                routine={editingNow}
                members={members}
                chores={chores}
                memberId={member?.memberId.toString() ?? ''}
                onClose={() => {
                    setEditorOpen(false);
                    setEditing(undefined);
                }}
                onChanged={() => setProblems([])}
            />
        </>
    );
};

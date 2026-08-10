import { useCallback, useMemo, useState } from 'react';

import type { CommandResult } from '@cratis/arc/commands';
import { Guid } from '@cratis/fundamentals';
import strings from 'Strings';

import { AllChores } from '../../Chores/Catalog/Catalog';
import { commandProblemsOrFallback } from '../../commandProblems';
import { AllMembers } from '../../Household/Members/Listing/Listing';
import { useIdentity } from '../../Identity/IdentityContext';
import { Rehearse } from '../Rehearsal/Rehearsal';
import { Retire } from '../Retire/Retire';
import { AllRoutines } from './Catalog';
import { buildCatalog, type RoutinePlan } from './routineCatalogState';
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
    const [routinesResult] = AllRoutines.use();
    const [membersResult] = AllMembers.use();
    const [choresResult] = AllChores.use();
    const [retire] = Retire.use();
    const [rehearse] = Rehearse.use();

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
                .filter(chore => !chore.isRetired)
                .map(chore => ({ id: chore.id.toString(), title: chore.title })),
        [choresResult.data]
    );

    const members = useMemo(
        () =>
            membersResult.data.map(member => ({
                id: member.id.toString(),
                name: member.name,
                avatar: member.avatar,
            })),
        [membersResult.data]
    );

    const show = useCallback((result: CommandResult<unknown>): boolean => {
        if (result.isSuccess) {
            setProblems([]);
            return true;
        }
        setProblems(
            commandProblemsOrFallback(
                result.validationResults.map(rejection => rejection.message),
                result.exceptionMessages,
                strings.routines.plan.failed
            )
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
        [retire, show]
    );

    const onRehearse = useCallback(
        async (routine: RoutinePlan) => {
            setRehearsing(routine.id);
            rehearse.routineId = Guid.parse(routine.id);
            const result = await rehearse.execute();
            setRehearsing(undefined);
            show(result);
        },
        [rehearse, show]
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
        ? groups
              .flatMap(group => group.routines)
              .find(candidate => candidate.id === editing.id) ?? editing
        : undefined;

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
                onRetire={routine => void onRetire(routine)}
                onRehearse={routine => void onRehearse(routine)}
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

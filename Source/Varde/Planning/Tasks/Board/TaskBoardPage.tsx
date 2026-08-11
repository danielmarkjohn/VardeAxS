import { useCallback, useMemo, useRef, useState } from 'react';

import type { CommandResult } from '@cratis/arc/commands';
import { Guid } from '@cratis/fundamentals';
import { useLocale } from 'Locales/useLocale';
import strings from 'Strings';

import { isParent } from '../../../appShellState';
import { commandProblemsOrFallback } from '../../../commandProblems';
import { useQueryReach } from '../../../useQueryReach';
import { useSignedInMember } from '../../../Identity/IdentityContext';
import { Everyone } from '../../../Progression/Profile/Profile';
import { AddTaskSheet } from '../Add/AddTaskSheet';
import { ownerNameFor, type MemberLike } from '../Add/addTaskState';
import { Complete } from '../Complete/Complete';
import { Drop } from '../Drop/Drop';
import { ReassignTaskSheet } from '../Reassign/ReassignTaskSheet';
import { Reopen } from '../Reopen/Reopen';
import { MoveTaskSheet, type MovableTask } from '../Reschedule/MoveTaskSheet';
import { openingDayFor } from '../Reschedule/moveTaskState';
import { ForHousehold, ForMember } from './Board';
import { TaskBoardView, type TaskScope } from './TaskBoardView';
import { buildTaskBoard, taskIdOf, type TaskCard } from './taskBoardState';

/** A task that has just left the board, kept so it can be put straight back. */
interface ClosedTask {
    /** The task id. */
    readonly id: string;
    /** What it was called. */
    readonly title: string;
}

/** The task the reassign sheet is open on. */
interface ReassignTarget {
    readonly id: string;
    readonly title: string;
    readonly owner: string;
}

/** What a refused command says: the server's own words, with a fallback so nothing goes silent. */
const problemsFrom = (result: CommandResult<unknown>, fallback: string): readonly string[] =>
    commandProblemsOrFallback(
        result.validationResults.map(rejection => rejection.message),
        result.exceptionMessages,
        fallback
    );

/**
 * The household task board.
 *
 * On `/parent/tasks` rather than in the household shell: a household task is work somebody hands
 * out, which is the same register as the chore catalogue beside it. Lists, which the family keeps
 * together, are on `/house/lists`.
 *
 * Two queries, one shape. `ForMember` answers what concerns this person — their tasks plus the ones
 * nobody has — and `ForHousehold` answers everything still open; the scope toggle picks between
 * them, and only the chosen one runs, through `when()`. Both take a member id, and in
 * `ForHousehold`'s case it is *not* a filter: it is what makes `isMine` mean anything.
 *
 * ⚠ Both are snapshots, so every command is followed by a re-perform. The observable `AllTasks` on
 * `Tasks/Register` is the live alternative the design doc asks for, and it is not used here: every
 * `Observe()` query in this application currently settles on an empty set, and the board's derived
 * flags — overdue, due today, mine — only exist on `TaskBoardEntry` anyway.
 *
 * `Reopen` reverses both `Complete` and `Drop`, and it needs a handle: a closed task leaves the
 * board entirely, because both queries return open tasks only. So the task that just left stays in
 * view as one line with "Put it back" on it, which is the affordance the design corpus asks to be
 * first-class rather than buried.
 */
export const TaskBoardPage = () => {
    const member = useSignedInMember();
    const { locale } = useLocale();

    const memberId = member.memberId;
    const [scope, setScope] = useState<TaskScope>('mine');

    const [mine, refreshMine] = ForMember.when(scope === 'mine').use({ memberId });
    const [household, refreshHousehold] = ForHousehold.when(scope === 'household').use({ memberId });
    const [everyone] = Everyone.use();

    const [complete] = Complete.use();
    const [drop] = Drop.use();
    const [reopen] = Reopen.use();

    const [busy, setBusy] = useState<string | undefined>(undefined);
    const [problems, setProblems] = useState<readonly string[]>([]);
    const [closed, setClosed] = useState<ClosedTask | undefined>(undefined);
    const [adding, setAdding] = useState(false);
    const [reassigning, setReassigning] = useState<ReassignTarget | undefined>(undefined);
    const [moving, setMoving] = useState<MovableTask | undefined>(undefined);

    // `useQuery` hands back a fresh `perform` closure on every render, so both are held in a ref
    // rather than in a dependency array.
    const performRefresh = useRef({ mine: refreshMine, household: refreshHousehold });
    performRefresh.current = { mine: refreshMine, household: refreshHousehold };

    const reload = useCallback(async () => {
        const refresh =
            scope === 'mine' ? performRefresh.current.mine : performRefresh.current.household;
        await refresh({ memberId });
    }, [memberId, scope]);

    const board = scope === 'mine' ? mine : household;
    const entries = board.data;

    const groups = useMemo(() => buildTaskBoard(entries, { busy }), [entries, busy]);

    const members = useMemo<readonly MemberLike[]>(
        () =>
            (everyone.data ?? []).map(profile => ({
                memberId: profile.memberId,
                name: profile.name,
            })),
        [everyone.data]
    );

    /*
     * Names are read off `Profile.Everyone` rather than `Members/Listing/AllMembers`, and the reason
     * is mechanical rather than semantic: `AllMembers` is an observable query, and every observable
     * query in this application currently settles on an empty set. Only the id and the name are
     * taken — nothing on this board shows a level, a streak or a balance, and it must not, because
     * "ring rørleggeren" is not allowed to earn anybody a point.
     */
    const ownerNames = useMemo(() => {
        const names: Record<string, string> = {};
        for (const entry of entries ?? []) {
            names[taskIdOf(entry)] = ownerNameFor(
                members,
                entry.owner?.toString(),
                strings.planning.tasks.nobody
            );
        }
        return names;
    }, [entries, members]);

    const close = useCallback(
        async (card: TaskCard, kind: 'complete' | 'drop') => {
            setProblems([]);
            setBusy(card.id);

            const command = kind === 'complete' ? complete : drop;
            command.taskId = Guid.parse(card.id);
            const result = await command.execute();

            setBusy(undefined);

            if (!result.isSuccess) {
                setProblems(
                    problemsFrom(
                        result,
                        kind === 'complete'
                            ? strings.planning.tasks.completeFailed
                            : strings.planning.tasks.dropFailed
                    )
                );
                return;
            }

            setClosed({ id: card.id, title: card.entry.title });
            await reload();
        },
        [complete, drop, reload]
    );

    const putBack = useCallback(async () => {
        if (!closed) return;

        setProblems([]);
        setBusy(closed.id);

        reopen.taskId = Guid.parse(closed.id);
        const result = await reopen.execute();

        setBusy(undefined);

        if (!result.isSuccess) {
            setProblems(problemsFrom(result, strings.planning.tasks.reopenFailed));
            return;
        }

        setClosed(undefined);
        await reload();
    }, [closed, reload, reopen]);

    /**
     * Opens the move sheet on one task.
     *
     * The day it opens on is resolved here rather than inside the sheet, so the sheet takes a plain
     * `'YYYY-MM-DD'` and stays free of how a `DateOnly` arrives on the wire — the same split every
     * other sheet on this board uses, and the reason `openingDayFor` is specced without a server.
     */
    const openMove = useCallback(
        (card: TaskCard) =>
            setMoving({
                id: card.id,
                title: card.entry.title,
                day: openingDayFor(card.entry.due),
            }),
        []
    );

    /*
     * ⚠ The scope toggle is in the wait key, not just in the waiting expression. Switching board
     * starts a second query while the first is still out — `when()` disables one and enables the
     * other, and `isPerforming` never touches false between them — so without it the incoming board
     * would inherit the outgoing board's elapsed clock and could announce the house unreachable
     * before it had asked. See `useQueryReach`.
     */
    const reach = useQueryReach(board.isPerforming, undefined, `${memberId.toString()}:${scope}`);

    return (
        <TaskBoardView
            groups={groups}
            scope={scope}
            locale={locale}
            loading={board.isPerforming && (entries?.length ?? 0) === 0}
            hasNoAnswer={reach === 'unreachable'}
            onTryAgain={() => void reload()}
            canManage={isParent(member.role)}
            ownerNames={ownerNames}
            problems={problems}
            undo={closed}
            onScopeChange={next => {
                setProblems([]);
                setScope(next);
            }}
            onNewTask={() => setAdding(true)}
            onComplete={card => void close(card, 'complete')}
            onMove={openMove}
            onDrop={card => void close(card, 'drop')}
            onReassign={card =>
                setReassigning({
                    id: card.id,
                    title: card.entry.title,
                    owner: card.entry.isUnassigned ? '' : (card.entry.owner?.toString() ?? ''),
                })
            }
            onReopen={() => void putBack()}
            onDismissUndo={() => setClosed(undefined)}
            sheets={
                <>
                    <AddTaskSheet
                        open={adding}
                        members={members}
                        memberId={memberId.toString()}
                        onClose={() => setAdding(false)}
                        onAdded={() => void reload()}
                    />
                    <ReassignTaskSheet
                        task={reassigning}
                        members={members}
                        onClose={() => setReassigning(undefined)}
                        onReassigned={() => void reload()}
                    />
                    {/* ⚠ The way off an overdue band that is not a lie, and the only one a child
                        has: `Drop` is parent-only, so before this existed a task she wrote down and
                        did not get to went red and stayed red. */}
                    <MoveTaskSheet
                        task={moving}
                        onClose={() => setMoving(undefined)}
                        onMoved={() => void reload()}
                    />
                </>
            }
        />
    );
};

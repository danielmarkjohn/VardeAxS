import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import type { CommandResult } from '@cratis/arc/commands';
import { Guid } from '@cratis/fundamentals';
import { EmptyState, NoAnswerScreen } from 'Components';
import strings from 'Strings';

import { isParent } from '../../../appShellState';
import { commandProblemsOrFallback } from '../../../commandProblems';
import { houseReturnFrom } from '../../../houseShellState';
import { useIdentity } from '../../../Identity/IdentityContext';
import { useQueryReach } from '../../../useQueryReach';
import { AddItem } from '../AddItem/AddItem';
import { Archive } from '../Archive/Archive';
import { Clear } from '../Clear/Clear';
import { RemoveItem } from '../RemoveItem/RemoveItem';
import { TickItem } from '../TickItem/TickItem';
import { UntickItem } from '../UntickItem/UntickItem';
import { ListById } from './Detail';
import { ListDetailView, type ItemDraft } from './ListDetailView';
import {
    applyTicks,
    canSweepTicked,
    hasLoaded,
    itemIdOf,
    itemsOf,
    splitItems,
    type ListItemLike,
    type TickOverrides,
} from './listsState';

/** A composer with nothing in it. */
const emptyDraft: ItemDraft = { title: '', quantity: '', note: '' };

/**
 * Where leaving this screen goes.
 *
 * ⚠ Both exits used to be `navigate('..')`, and both landed on `/house/today`. `'..'` climbs the
 * *route* tree rather than the URL, and the route above `lists/:listId` is the shell's `/house/*`
 * mount — so back from a list reached the shell's index, which redirects to the landing screen. The
 * reasoning, and what three browser runs measured, is on `houseReturnFrom`.
 */
const backToLists = houseReturnFrom('list-detail');

/**
 * What a refused command says.
 *
 * The server's own words, unrewritten — `PlanningMessages` answers in the household's language, so
 * a rule about an archived list or an empty sweep arrives ready to read. The fallback exists for the
 * refusal that arrives with nothing on it at all: a control that stops spinning and says nothing is
 * the worst of the three outcomes.
 */
const problemsFrom = (result: CommandResult<unknown>, fallback: string): readonly string[] =>
    commandProblemsOrFallback(
        result.validationResults.map(rejection => rejection.message),
        result.exceptionMessages,
        fallback
    );

/**
 * One list, with everything on it.
 *
 * Mounted from `HouseShell` at `/house/lists/:listId`. Everything that writes is a separate slice —
 * `AddItem`, `TickItem`, `UntickItem`, `RemoveItem`, `Clear`, `Archive` — and every one of them is
 * followed by a re-perform of `ListById`, which is a snapshot query and does not push.
 *
 * A tick is optimistic in appearance and honest in fact. `overrides` moves the tick under the finger
 * immediately; the entry itself is never mutated, and a refusal removes the override so the line
 * goes back to exactly what the server last said rather than to a guess. Reversibility is the
 * feature here: a fat finger on a phone in a shop is the most common thing that happens to a
 * shopping list, and the same target unticks.
 */
export const ListDetailPage = () => {
    const navigate = useNavigate();
    const { listId } = useParams();
    const { member } = useIdentity();

    const isRealId = Boolean(listId) && Guid.isGuid(listId!);

    const [list, refresh] = ListById.when(isRealId).use(
        isRealId ? { listId: Guid.parse(listId!) } : undefined
    );

    const [addItem] = AddItem.use();
    const [tickItem] = TickItem.use();
    const [untickItem] = UntickItem.use();
    const [removeItem] = RemoveItem.use();
    const [clear] = Clear.use();
    const [archive] = Archive.use();

    const [draft, setDraft] = useState<ItemDraft>(emptyDraft);
    const [overrides, setOverrides] = useState<TickOverrides>({});
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    // `useQuery` hands back a fresh `perform` closure on every render, so it is held in a ref rather
    // than in a dependency array — otherwise every callback below would be rebuilt on every render.
    const performRefresh = useRef(refresh);
    performRefresh.current = refresh;

    /*
     * Which wait this is, for `useQueryReach`. The list id alone is not enough: a *Try again* tapped
     * while the house is still down re-performs a query that is still out, so `isPerforming` never
     * goes false across the tap and the deadline would still be measuring the wait she was trying to
     * end. Bumped by every reload, because each one begins a wait of its own.
     */
    const [attempt, setAttempt] = useState(0);

    const reload = useCallback(async () => {
        if (!isRealId) return;
        setAttempt(previous => previous + 1);
        setOverrides({});
        await performRefresh.current({ listId: Guid.parse(listId!) });
    }, [isRealId, listId]);

    const items = useMemo(() => applyTicks(itemsOf(list.data), overrides), [list.data, overrides]);
    const lines = useMemo(() => splitItems(items), [items]);

    const onToggle = useCallback(
        async (item: ListItemLike, ticked: boolean) => {
            const id = itemIdOf(item);
            setProblems([]);
            setOverrides(current => ({ ...current, [id]: ticked }));

            const command = ticked ? tickItem : untickItem;
            command.listId = Guid.parse(listId!);
            command.itemId = Guid.parse(id);
            const result = await command.execute();

            if (!result.isSuccess) {
                // Back to whatever the server last said, rather than to the opposite of the tap.
                setOverrides(current => {
                    const rest = { ...current };
                    delete rest[id];
                    return rest;
                });
                setProblems(problemsFrom(result, strings.planning.list.tickFailed));
                return;
            }

            await reload();
        },
        [listId, reload, tickItem, untickItem]
    );

    const onRemove = useCallback(
        async (item: ListItemLike) => {
            setProblems([]);
            setBusy(true);

            removeItem.listId = Guid.parse(listId!);
            removeItem.itemId = Guid.parse(itemIdOf(item));
            const result = await removeItem.execute();

            setBusy(false);
            if (!result.isSuccess) {
                setProblems(problemsFrom(result, strings.planning.list.removeFailed));
                return;
            }

            await reload();
        },
        [listId, reload, removeItem]
    );

    const onAdd = useCallback(async () => {
        setProblems([]);
        setBusy(true);

        addItem.listId = Guid.parse(listId!);
        addItem.title = draft.title.trim();
        addItem.quantity = draft.quantity.trim();
        addItem.note = draft.note.trim();
        const result = await addItem.execute();

        setBusy(false);
        if (!result.isSuccess) {
            setProblems(problemsFrom(result, strings.planning.list.addFailed));
            return;
        }

        setDraft(emptyDraft);
        await reload();
    }, [addItem, draft, listId, reload]);

    const onClear = useCallback(async () => {
        setProblems([]);
        setBusy(true);

        clear.listId = Guid.parse(listId!);
        const result = await clear.execute();

        setBusy(false);
        if (!result.isSuccess) {
            setProblems(problemsFrom(result, strings.planning.list.clearFailed));
            return;
        }

        await reload();
    }, [clear, listId, reload]);

    const onArchive = useCallback(async () => {
        setProblems([]);
        setBusy(true);

        archive.listId = Guid.parse(listId!);
        const result = await archive.execute();

        setBusy(false);
        if (!result.isSuccess) {
            setProblems(problemsFrom(result, strings.planning.list.archiveFailed));
            return;
        }

        navigate(backToLists);
    }, [archive, listId, navigate]);

    /*
     * ⚠ **Three states, and the third one used to be unreachable in both directions.** Arc leaves
     * `isPerforming` true for ever when a query fails at the transport (`queryReachState.ts`), so
     * this branch was a permanent «Henter lista …». Adding a deadline alone would have been worse
     * than the stall: `isPerforming` going false drops straight to *"this list does not exist"*,
     * which is a confident, checkable, false statement about the household's own data — the same
     * shape as a board telling a child she has no chores because the query never arrived.
     *
     * So the deadline and the third sentence land together. Not-found is a server answer and stays
     * exactly where it was, said only when the server has actually answered.
     */
    const reach = useQueryReach(list.isPerforming, undefined, `${listId ?? ''}:${attempt}`);

    if (!hasLoaded(list.data)) {
        if (reach === 'unreachable') {
            return <NoAnswerScreen onTryAgain={() => void reload()} />;
        }

        return (
            <EmptyState
                icon={list.isPerforming ? 'clock' : 'basket'}
                size='lg'
                headingLevel='h1'
                title={
                    list.isPerforming
                        ? strings.planning.list.loading
                        : strings.planning.list.notFound
                }
                description={
                    list.isPerforming ? undefined : strings.planning.list.notFoundHelp
                }
            />
        );
    }

    return (
        <ListDetailView
            title={list.data.title}
            lines={lines}
            canManage={isParent(member?.role)}
            canSweep={canSweepTicked(items)}
            isArchived={Boolean(list.data.isArchived)}
            draft={draft}
            canAdd={draft.title.trim().length > 0}
            busy={busy}
            problems={problems}
            onToggle={(item, ticked) => void onToggle(item, ticked)}
            onRemove={item => void onRemove(item)}
            onDraftChange={setDraft}
            onAdd={() => void onAdd()}
            onClear={() => void onClear()}
            onArchive={() => void onArchive()}
            onBack={() => navigate(backToLists)}
        />
    );
};

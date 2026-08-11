import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { listDetailPathTo } from '../../../houseShellState';
import { useQueryReach } from '../../../useQueryReach';
import { StartListSheet } from '../Start/StartListSheet';
import { ActiveLists } from './Detail';
import { ListsView } from './ListsView';
import { summarizeAll, type ListSummary } from './listsState';

/**
 * Every list the household is keeping.
 *
 * Mounted from `HouseShell` at `/house/lists`, and it sits in the `Detail` slice folder beside
 * `ListDetailPage` because both read `HouseholdList` — the overview is that read model listed, not a
 * second query.
 *
 * `ActiveLists` is a snapshot: it does not push, so the screen re-performs it after a list is
 * started. Nothing else on this screen writes.
 */
export const ListsPage = () => {
    const navigate = useNavigate();
    const [lists, refresh] = ActiveLists.use();
    const [starting, setStarting] = useState(false);

    const summaries = useMemo(() => summarizeAll(lists.data), [lists.data]);

    // ⚠ `listDetailPathTo`, never the bare id. `navigate(summary.id)` resolved correctly — this
    // screen is mounted at exactly `/house/lists` and nowhere else, so the current location and the
    // route's own path were the same string — and that is the whole objection to it. A relative
    // target inside a descendant `<Routes>` that is right by virtue of where it happens to be
    // mounted is one move away from the defect on `housePathTo`, and the shell's index route was
    // corrected for exactly this reason after being right by accident for exactly this long.
    const openList = (summary: ListSummary) => navigate(listDetailPathTo(summary.id));

    /*
     * ⚠ **`exceptionMessages` is the app's only query-side error reader and it cannot see this one.**
     * A query that fails at the transport never reaches the code that would fill it: Arc's `useQuery`
     * swallows the rejection inside its `catch`, so the result stays at
     * `QueryResultWithState.initial` — no exceptions, `isSuccess` true, `isPerforming` true for ever
     * (`queryReachState.ts`). This screen therefore looked better defended than every other one and
     * stalled exactly the same way. The deadline is the only instrument that reaches the case.
     */
    /*
     * ⚠ The attempt counter is the wait key, and without it the *Try again* below is decorative
     * during the only outage it is ever shown in: the tap re-performs a query that is still out, so
     * `isPerforming` never goes false across it and the clock would still be holding the first
     * wait — putting the notice back in the frame it was cleared.
     */
    const [attempt, setAttempt] = useState(0);
    const reach = useQueryReach(lists.isPerforming, undefined, attempt);

    const onTryAgain = () => {
        setAttempt(previous => previous + 1);
        void refresh();
    };

    return (
        <ListsView
            summaries={summaries}
            loading={lists.isPerforming && summaries.length === 0}
            hasNoAnswer={reach === 'unreachable'}
            onTryAgain={onTryAgain}
            problems={lists.exceptionMessages}
            onOpen={openList}
            onStartList={() => setStarting(true)}
            sheet={
                <StartListSheet
                    open={starting}
                    onClose={() => setStarting(false)}
                    onStarted={listId => {
                        void refresh();
                        navigate(listDetailPathTo(listId));
                    }}
                />
            }
        />
    );
};

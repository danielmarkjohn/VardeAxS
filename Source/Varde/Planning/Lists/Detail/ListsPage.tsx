import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';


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

    const openList = (summary: ListSummary) => navigate(summary.id);

    return (
        <ListsView
            summaries={summaries}
            loading={lists.isPerforming && summaries.length === 0}
            problems={lists.exceptionMessages}
            onOpen={openList}
            onStartList={() => setStarting(true)}
            sheet={
                <StartListSheet
                    open={starting}
                    onClose={() => setStarting(false)}
                    onStarted={listId => {
                        void refresh();
                        navigate(listId);
                    }}
                />
            }
        />
    );
};

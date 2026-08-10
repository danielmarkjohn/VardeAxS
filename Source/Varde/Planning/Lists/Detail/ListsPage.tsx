import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useSurfaceMode } from 'DesignSystem';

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
    const { surface } = useSurfaceMode();
    const [lists, refresh] = ActiveLists.use();
    const [starting, setStarting] = useState(false);

    // Same reasoning as the shell: the kiosk variant does not scroll by design, and a household
    // that keeps six lists is already taller than a wall tablet.
    const variant = surface === 'desktop' ? 'desktop' : 'phone';

    const summaries = useMemo(() => summarizeAll(lists.data), [lists.data]);

    const openList = (summary: ListSummary) => navigate(summary.id);

    return (
        <ListsView
            summaries={summaries}
            variant={variant}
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

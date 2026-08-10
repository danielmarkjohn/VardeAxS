import { useMemo } from 'react';

import { AtThisTimeOfYear, MostOften, NotForALongTime } from './Usually';
import { UsuallyView, type MemoryList } from './UsuallyView';
import { rememberedCards } from './usuallyState';

/**
 * What the household usually has — the institutional-memory payoff.
 *
 * Three snapshot queries, none of which takes a parameter, and all of which are open to everybody in
 * the house. They are read-only and nothing on this panel writes anything, so there is no refresh to
 * arrange: the panel is re-read whenever the screen it sits on is mounted.
 *
 * Mounted at `/house/usually`. It began as a footer panel under `/house/meals`, because `HouseShell`
 * was not this module's file to edit at the time — the design brief named both arrangements ("as a
 * second panel, or its own tab") and the panel was the one that needed nobody else's file. It has
 * its own path now, which is the shape the brief preferred: the week and the household's history
 * with a dish are two questions, and the second one was arriving unasked underneath the first.
 *
 * ⚠ **`ForOccasion` is deliberately absent** — the query that answers "what do we usually have at
 * Christmas". See {@link UsuallyView} for what is broken and why nothing here works around it.
 */
export const UsuallyPage = () => {
    const [seasonal] = AtThisTimeOfYear.use();
    const [forgotten] = NotForALongTime.use();
    const [staples] = MostOften.use();

    const lists = useMemo<readonly MemoryList[]>(
        () => [
            {
                key: 'atThisTimeOfYear',
                dishes: rememberedCards(seasonal.data),
                loading: seasonal.isPerforming,
            },
            {
                key: 'notForALongTime',
                dishes: rememberedCards(forgotten.data),
                loading: forgotten.isPerforming,
            },
            { key: 'mostOften', dishes: rememberedCards(staples.data), loading: staples.isPerforming },
        ],
        [
            seasonal.data,
            seasonal.isPerforming,
            forgotten.data,
            forgotten.isPerforming,
            staples.data,
            staples.isPerforming,
        ]
    );

    return <UsuallyView lists={lists} />;
};

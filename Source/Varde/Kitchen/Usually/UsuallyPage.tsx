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
 * ⚠ **It is a panel, not a route.** `HouseShell` is not this module's file to edit, so the memory
 * lists reach the household by sharing `/house/meals` with the week rather than by claiming a path
 * of their own. The design brief names both arrangements ("as a second panel, or its own tab") and
 * this is the one that needs nobody else's file. A `/house/usually` route is the better long-term
 * shape once the shell can take one.
 *
 * ⚠ **`ForOccasion` is available but not yet drawn here** — the query that answers "what do we
 * usually have at Christmas". It was unreachable when this screen was built, because the proxy
 * generator dropped its enum parameter; that is fixed, and it now takes a `DishOccasions` mask, so
 * `ForOccasion.use({ occasion: Occasion.christmas })` works. The fourth list is owed work rather
 * than a blocked one. See {@link UsuallyView}.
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

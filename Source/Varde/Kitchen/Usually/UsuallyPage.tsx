import { useMemo, useState } from 'react';

import { Today as BalanceToday } from '../Balancing/Balancing';
import { toDateParts, type DateParts } from '../kitchenDates';
import { occasionsIn } from '../kitchenTags';
import type { Occasion } from '../Occasion';
import { OccasionPickerSheet } from './OccasionPickerSheet';
import { AtThisTimeOfYear, ForOccasion, MostOften, NotForALongTime } from './Usually';
import { UsuallyView, type MemoryList, type OccasionMemory } from './UsuallyView';
import { occasionInFocus, rememberedCards } from './usuallyState';

/** Today, as the browser sees it. Only ever the fallback — see the note in {@link UsuallyPage}. */
const browserToday = (): DateParts => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
};

/**
 * What the household usually has — the institutional-memory payoff.
 *
 * Four snapshot queries, all of them open to everybody in the house. Nothing on this screen writes
 * anything, so there is no refresh to arrange: it is re-read whenever it is mounted.
 *
 * Mounted at `/house/usually`. It began as a footer panel under `/house/meals`, because `HouseShell`
 * was not this module's file to edit at the time — the design brief named both arrangements ("as a
 * second panel, or its own tab") and the panel was the one that needed nobody else's file. It has
 * its own path now, which is the shape the brief preferred: the week and the household's history
 * with a dish are two questions, and the second one was arriving unasked underneath the first.
 *
 * ── The occasion list, and where its occasion comes from ─────────────────────────────────────────
 *
 * `ForOccasion` is the query the whole module is arranged around, and the only one here that takes
 * an argument. Its argument is a **mask**, so an occasion is not a selection out of seven but a set
 * of them — {@link OccasionPickerSheet} is where the household changes it, and where the reasoning
 * for that shape rather than a dropdown is written down. Until they do, {@link occasionInFocus}
 * answers: the season if there is one, and Christmas otherwise.
 *
 * ── Where "today" comes from ─────────────────────────────────────────────────────────────────────
 *
 * `MealBalance.on` — the server's own answer, resolved through `IHouseholdClock` in the household's
 * time zone — with the browser's date as the fallback and nothing more. That is a whole-diary read
 * to learn a date, which is worth stating plainly: the reason it is worth it is that the occasion
 * this screen opens on has to agree with the season `AtThisTimeOfYear` used, and that one is
 * computed on the server. A tablet whose clock had drifted over the turn of December would put
 * "around now, other years" and "what we usually have at Christmas" on either side of the same
 * screen disagreeing about whether jul had started.
 */
export const UsuallyPage = () => {
    const [seasonal] = AtThisTimeOfYear.use();
    const [forgotten] = NotForALongTime.use();
    const [staples] = MostOften.use();
    const [balance] = BalanceToday.use();

    /** The occasion the household asked for, or `undefined` while the default still stands. */
    const [asked, setAsked] = useState<Occasion | undefined>(undefined);
    const [picking, setPicking] = useState(false);

    const today = toDateParts(balance.data?.on) ?? browserToday();

    // Keyed on the day rather than on the object: `toDateParts` and `browserToday` each build a
    // fresh one every render, so the identity changes on every pass while the date it names does not.
    const dayKey = `${today.year}-${today.month}-${today.day}`;
    const occasion = useMemo(() => asked ?? occasionInFocus(today), [asked, dayKey]);

    const [remembered] = ForOccasion.use({ occasion });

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

    const forOccasion = useMemo<OccasionMemory>(
        () => ({
            occasions: occasionsIn(occasion),
            dishes: rememberedCards(remembered.data),
            loading: remembered.isPerforming,
            onChoose: () => setPicking(true),
        }),
        [occasion, remembered.data, remembered.isPerforming]
    );

    return (
        <>
            <UsuallyView occasion={forOccasion} lists={lists} />

            {picking && (
                <OccasionPickerSheet
                    chosen={forOccasion.occasions}
                    onClose={() => setPicking(false)}
                    onConfirm={mask => {
                        setAsked(mask);
                        setPicking(false);
                    }}
                />
            )}
        </>
    );
};

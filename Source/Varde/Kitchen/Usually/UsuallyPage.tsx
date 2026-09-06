import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NoAnswerNotice } from 'Components';
import strings from 'Strings';

import { Today as BalanceToday } from '../Balancing/Balancing';
import { toDateParts, type DateParts } from '../kitchenDates';
import { occasionsIn } from '../kitchenTags';
import type { Occasion } from '../Occasion';
import { OccasionPickerSheet } from './OccasionPickerSheet';
import { AtThisTimeOfYear, ForOccasion, MostOften, NotForALongTime } from './Usually';
import { UsuallyView, type MemoryList, type OccasionMemory } from './UsuallyView';
import { occasionInFocus, rememberedCards } from './usuallyState';
import { useQueryReach } from '../../useQueryReach';

/** Today, as the browser sees it. Only ever the fallback — see the note in {@link UsuallyPage}. */
const browserToday = (): DateParts => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
};

type UsuallyQuery = 'seasonal' | 'forgotten' | 'staples' | 'balance' | 'remembered';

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
    const [seasonal, refreshSeasonal] = AtThisTimeOfYear.use();
    const [forgotten, refreshForgotten] = NotForALongTime.use();
    const [staples, refreshStaples] = MostOften.use();
    const [balance, refreshBalance] = BalanceToday.use();

    /** The occasion the household asked for, or `undefined` while the default still stands. */
    const [asked, setAsked] = useState<Occasion | undefined>(undefined);
    const [picking, setPicking] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [retrying, setRetrying] = useState<ReadonlySet<UsuallyQuery>>(new Set());
    const lastBalance = useRef(balance.data);

    if (balance.isReady && balance.isSuccess) {
        lastBalance.current = balance.data;
    }

    const balanceData = balance.isSuccess ? balance.data : lastBalance.current;
    const today = toDateParts(balanceData?.on) ?? browserToday();

    // Keyed on the day rather than on the object: `toDateParts` and `browserToday` each build a
    // fresh one every render, so the identity changes on every pass while the date it names does not.
    const dayKey = `${today.year}-${today.month}-${today.day}`;
    const occasion = useMemo(() => asked ?? occasionInFocus(today), [asked, dayKey]);

    const [remembered, refreshRemembered] = ForOccasion.use({ occasion });
    const previousOccasion = useRef(occasion);
    const rememberedBeforeOccasionChange = useRef(remembered);
    const rememberedByOccasion = useRef(new Map<Occasion, typeof remembered.data>());
    const [occasionPending, setOccasionPending] = useState(false);
    const occasionChanged = previousOccasion.current !== occasion;

    useEffect(() => {
        if (!occasionChanged) return;

        previousOccasion.current = occasion;
        rememberedBeforeOccasionChange.current = remembered;
        setOccasionPending(true);
    }, [occasion, occasionChanged, remembered]);

    useEffect(() => {
        if (occasionPending && remembered !== rememberedBeforeOccasionChange.current) {
            setOccasionPending(false);
        }
    }, [occasionPending, remembered]);

    const lastSeasonal = useRef(seasonal.data);
    const lastForgotten = useRef(forgotten.data);
    const lastStaples = useRef(staples.data);
    if (seasonal.isReady && seasonal.isSuccess) lastSeasonal.current = seasonal.data;
    if (forgotten.isReady && forgotten.isSuccess) lastForgotten.current = forgotten.data;
    if (staples.isReady && staples.isSuccess) lastStaples.current = staples.data;
    if (
        !occasionPending &&
        !occasionChanged &&
        remembered.isReady &&
        remembered.isSuccess
    ) {
        rememberedByOccasion.current.set(occasion, remembered.data);
    }

    const seasonalData = seasonal.isSuccess ? seasonal.data : lastSeasonal.current;
    const forgottenData = forgotten.isSuccess ? forgotten.data : lastForgotten.current;
    const staplesData = staples.isSuccess ? staples.data : lastStaples.current;
    const rememberedData =
        occasionPending || occasionChanged
            ? []
            : remembered.isSuccess
              ? remembered.data
              : (rememberedByOccasion.current.get(occasion) ?? []);

    const startRetry = useCallback(
        (key: UsuallyQuery, operation: () => Promise<void>) => {
            setRetrying((current) => new Set(current).add(key));
            void Promise.resolve()
                .then(operation)
                .finally(() =>
                    setRetrying((current) => {
                        const next = new Set(current);
                        next.delete(key);
                        return next;
                    }),
                );
        },
        [],
    );

    const seasonalRetrying = retrying.has('seasonal');
    const forgottenRetrying = retrying.has('forgotten');
    const staplesRetrying = retrying.has('staples');
    const balanceRetrying = retrying.has('balance');
    const rememberedRetrying = retrying.has('remembered');
    const seasonalReach = useQueryReach(
        seasonal.isPerforming || seasonalRetrying,
        undefined,
        `seasonal:${attempt}`,
    );
    const forgottenReach = useQueryReach(
        forgotten.isPerforming || forgottenRetrying,
        undefined,
        `forgotten:${attempt}`,
    );
    const staplesReach = useQueryReach(
        staples.isPerforming || staplesRetrying,
        undefined,
        `staples:${attempt}`,
    );
    const balanceReach = useQueryReach(
        balance.isPerforming || balanceRetrying,
        undefined,
        `balance:${attempt}`,
    );
    const rememberedReach = useQueryReach(
        remembered.isPerforming ||
            rememberedRetrying ||
            occasionPending ||
            occasionChanged,
        undefined,
        `${occasion}:${attempt}`,
    );

    const seasonalUnreachable =
        (!seasonalRetrying && seasonal.isReady && !seasonal.isSuccess) ||
        seasonalReach === 'unreachable';
    const forgottenUnreachable =
        (!forgottenRetrying && forgotten.isReady && !forgotten.isSuccess) ||
        forgottenReach === 'unreachable';
    const staplesUnreachable =
        (!staplesRetrying && staples.isReady && !staples.isSuccess) ||
        staplesReach === 'unreachable';
    const balanceUnreachable =
        (!balanceRetrying && balance.isReady && !balance.isSuccess) ||
        balanceReach === 'unreachable';
    const rememberedUnreachable =
        (!rememberedRetrying &&
            !occasionPending &&
            remembered.isReady &&
            !remembered.isSuccess) ||
        rememberedReach === 'unreachable';
    const unreachable =
        seasonalUnreachable ||
        forgottenUnreachable ||
        staplesUnreachable ||
        balanceUnreachable ||
        rememberedUnreachable;
    const hasRememberedData =
        seasonalData.length > 0 ||
        forgottenData.length > 0 ||
        staplesData.length > 0 ||
        rememberedData.length > 0;

    const onTryAgain = useCallback(() => {
        setAttempt((previous) => previous + 1);
        startRetry('seasonal', refreshSeasonal);
        startRetry('forgotten', refreshForgotten);
        startRetry('staples', refreshStaples);
        startRetry('balance', refreshBalance);
        startRetry('remembered', () => refreshRemembered({ occasion }));
    }, [
        occasion,
        refreshBalance,
        refreshForgotten,
        refreshRemembered,
        refreshSeasonal,
        refreshStaples,
        startRetry,
    ]);

    const lists = useMemo<readonly MemoryList[]>(
        () => [
            {
                key: 'atThisTimeOfYear',
                dishes: rememberedCards(seasonalData),
                loading: seasonalReach === 'waiting',
                unreachable: seasonalUnreachable,
            },
            {
                key: 'notForALongTime',
                dishes: rememberedCards(forgottenData),
                loading: forgottenReach === 'waiting',
                unreachable: forgottenUnreachable,
            },
            {
                key: 'mostOften',
                dishes: rememberedCards(staplesData),
                loading: staplesReach === 'waiting',
                unreachable: staplesUnreachable,
            },
        ],
        [
            seasonalData,
            seasonalReach,
            seasonalUnreachable,
            forgottenData,
            forgottenReach,
            forgottenUnreachable,
            staplesData,
            staplesReach,
            staplesUnreachable,
        ],
    );

    const forOccasion = useMemo<OccasionMemory>(
        () => ({
            occasions: occasionsIn(occasion),
            dishes: rememberedCards(rememberedData),
            loading: rememberedReach === 'waiting',
            unreachable: rememberedUnreachable,
            onChoose: () => setPicking(true),
        }),
        [occasion, rememberedData, rememberedReach, rememberedUnreachable],
    );

    return (
        <>
            <div className='flex flex-col gap-4'>
                {unreachable && (
                    <NoAnswerNotice
                        message={strings.common.noAnswer.child.line}
                        stale={hasRememberedData}
                        size='child'
                        onTryAgain={onTryAgain}
                    />
                )}
                <UsuallyView occasion={forOccasion} lists={lists} />
            </div>

            {picking && (
                <OccasionPickerSheet
                    chosen={forOccasion.occasions}
                    onClose={() => setPicking(false)}
                    onConfirm={(mask) => {
                        setAsked(mask);
                        setPicking(false);
                    }}
                />
            )}
        </>
    );
};

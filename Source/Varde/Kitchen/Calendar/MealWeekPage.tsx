import { useCallback, useMemo, useRef, useState } from 'react';

import type { CommandResult } from '@cratis/arc/commands';
import { Guid } from '@cratis/fundamentals';
import { useSurfaceMode } from 'DesignSystem';
import { useLocale } from 'Locales/useLocale';
import strings from 'Strings';

import { isParent } from '../../appShellState';
// The one day a wall tablet opens on is the same decision the family calendar makes, so it is the
// same function — see the note in `weekFocusState` about why a second copy is how the two weeks
// quietly stop agreeing.
import { focusedDayOf } from '../../Calendar/Week/weekFocusState';
import { commandProblemsOrFallback } from '../../commandProblems';
import { useQueryReach } from '../../useQueryReach';
import { useIdentity } from '../../Identity/IdentityContext';
import { Clear } from '../Clear/Clear';
import { DishPickerSheet } from '../DishPickerSheet';
import { formatDayAndMonth, formatWeekday, toDateOnly, toDateParts, type DateParts } from '../kitchenDates';
import { Make } from '../Make/Make';
import { Move } from '../Move/Move';
import { Plan } from '../Plan/Plan';
import { PlannedEntrySheet } from '../PlannedEntrySheet';
import { AllDishes } from '../Registry/Registry';
import { Today as BalanceToday } from '../Balancing/Balancing';
import { TonightPanel } from '../Tonight/TonightPanel';
import { ForWeekOf, ThisWeek } from './Calendar';
import { MealWeekView } from './MealWeekView';
import {
    balanceStripOf,
    dayKeyOf,
    mealWeekDays,
    weekAway,
    type MealDay,
    type MealEntry,
} from './mealWeekState';

/** Which sheet, if any, is up. */
type OpenSheet =
    /** Choosing a dish to plan on a day. */
    | { readonly kind: 'plan'; readonly day: MealDay }
    /** Choosing a dish to write up as having been made on a day. */
    | { readonly kind: 'make'; readonly day: MealDay }
    /** Moving or clearing a plan already on the calendar. */
    | { readonly kind: 'entry'; readonly entry: MealEntry };

/** Today, as the browser sees it. Only ever the fallback — see the note in {@link MealWeekPage}. */
const browserToday = (): DateParts => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
};

/**
 * What a refused command says.
 *
 * The validator messages arrive already localized — `Plan_DayHasGone`, `Make_DayHasNotHappened` and
 * the rest resolve under the request's UI culture — so they are shown verbatim. Exception messages
 * are merged in rather than swallowed, because this is an adult surface and a parent standing in the
 * kitchen is better served by "Failed to fetch" than by silence.
 */
const refusalOf = (result: CommandResult<unknown>, fallback: string): string =>
    commandProblemsOrFallback(
        result.validationResults.map(rejection => rejection.message),
        result.exceptionMessages,
        fallback
    )[0];

/**
 * What the household is eating this week.
 *
 * Mounted from `HouseShell` at `/house/meals`, and readable by everybody: "what's for dinner" is the
 * most-asked question in the house and it must be answerable by whoever is standing at the tablet.
 * The authoring controls are drawn only for a parent, as a rendering hint — every command behind
 * them carries its own `Roles` on the server.
 *
 * ── Where "today" comes from ─────────────────────────────────────────────────────────────────────
 *
 * `MealBalance.on` — the server's own answer, resolved through `IHouseholdClock` in the household's
 * time zone. The browser's date is the fallback and nothing more. A tablet whose clock has drifted,
 * or a phone carried into another time zone, would otherwise draw "today" on the wrong column while
 * every read model still keyed on the server's day, and the two halves of the screen would disagree
 * about which dinner had already happened.
 *
 * ── Why the queries are refreshed by hand ────────────────────────────────────────────────────────
 *
 * `ThisWeek`, `ForWeekOf` and `Today` are snapshot queries: they do not push. After `Plan`, `Move`,
 * `Clear` or `Make` succeeds the week and the observations are both re-read, together, so the grid
 * and the strip underneath it can never be describing two different states of the diary.
 */
export const MealWeekPage = () => {
    const { locale } = useLocale();
    const { surface } = useSurfaceMode();
    const { member } = useIdentity();
    const canAuthor = isParent(member?.role);

    /** The week being looked at, or `undefined` for the one the household is actually in. */
    const [anchor, setAnchor] = useState<DateParts | undefined>(undefined);

    /**
     * The day the household last tapped in the kiosk strip, or nothing if they have not.
     *
     * Deliberately *not* cleared when the arrows page: `focusedDayOf` drops a key the new week does
     * not hold, so paging falls back to today or to the Monday on its own.
     */
    const [chosenDay, setChosenDay] = useState<string | undefined>(undefined);
    const [sheet, setSheet] = useState<OpenSheet | undefined>(undefined);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | undefined>(undefined);

    const [thisWeek, refreshThisWeek] = ThisWeek.use();
    const [otherWeek, refreshOtherWeek] = ForWeekOf.when(anchor !== undefined).use(
        anchor ? { date: toDateOnly(anchor) } : undefined
    );
    const [balance, refreshBalance] = BalanceToday.use();
    const [registry] = AllDishes.use();

    const [plan] = Plan.use();
    const [move] = Move.use();
    const [clear] = Clear.use();
    const [make] = Make.use();

    // `useQuery` hands back a fresh `perform` closure on every render, so the three are held in a
    // ref rather than in a dependency array — otherwise every command handler would be rebuilt on
    // every render of the grid it is supposed to be independent of.
    const refresh = useRef({ thisWeek: refreshThisWeek, otherWeek: refreshOtherWeek, balance: refreshBalance });
    refresh.current = { thisWeek: refreshThisWeek, otherWeek: refreshOtherWeek, balance: refreshBalance };

    const week = anchor ? otherWeek.data : thisWeek.data;
    const loading = anchor ? otherWeek.isPerforming : thisWeek.isPerforming;

    /*
     * ⚠ The anchor is the wait key. Paging to another week starts `ForWeekOf` while `ThisWeek` may
     * still be out — `when()` swaps which of the two is enabled and `loading` never touches false
     * between them — so without it the week she paged to would inherit the elapsed clock of the week
     * she paged away from and could announce the house unreachable before asking. Same shape as the
     * task board's scope toggle. See `useQueryReach`.
     */
    const reach = useQueryReach(loading, undefined, anchor ? dayKeyOf(anchor) : 'this-week');

    const tryAgain = () => {
        void (anchor ? refresh.current.otherWeek({ date: toDateOnly(anchor) }) : refresh.current.thisWeek());
        void refresh.current.balance();
    };

    const today = toDateParts(balance.data?.on) ?? browserToday();
    const todayKey = dayKeyOf(today);

    // Keyed on the formatted day rather than on `today` itself: `toDateParts` builds a fresh object
    // every render, so the object identity changes on every pass while the date it names does not.
    const days = useMemo(() => mealWeekDays(week, today), [week, todayKey]);

    const strip = useMemo(() => balanceStripOf(balance.data), [balance.data]);

    const dishes = useMemo(
        () =>
            [...(registry.data ?? [])]
                .map(dish => ({ id: dish.id.toString(), name: dish.name }))
                .sort((left, right) => left.name.localeCompare(right.name, locale)),
        [registry.data, locale]
    );

    const reread = useCallback(async () => {
        await Promise.all([
            refresh.current.thisWeek(),
            anchor ? refresh.current.otherWeek({ date: toDateOnly(anchor) }) : Promise.resolve(),
            refresh.current.balance(),
        ]);
    }, [anchor]);

    /** Runs one command, renders whatever the server said, and re-reads on success. */
    const run = useCallback(
        async (execute: () => Promise<CommandResult<unknown>>, fallback: string) => {
            setBusy(true);
            setError(undefined);

            const result = await execute();

            setBusy(false);

            if (!result.isSuccess) {
                setError(refusalOf(result, fallback));
                return;
            }

            setSheet(undefined);
            await reread();
        },
        [reread]
    );

    const onPlan = useCallback(
        (day: MealDay, dishId: string) => {
            plan.dish = Guid.parse(dishId);
            plan.on = toDateOnly(day.date);
            void run(() => plan.execute(), strings.kitchen.plan.failed);
        },
        [plan, run]
    );

    const onMake = useCallback(
        (day: MealDay, dishId: string) => {
            make.dish = Guid.parse(dishId);
            make.on = toDateOnly(day.date);
            void run(() => make.execute(), strings.kitchen.make.failed);
        },
        [make, run]
    );

    const onMove = useCallback(
        (entry: MealEntry, to: DateParts) => {
            if (!entry.planId) return;
            move.plan = Guid.parse(entry.planId);
            move.on = toDateOnly(to);
            void run(() => move.execute(), strings.kitchen.plan.moveFailed);
        },
        [move, run]
    );

    const onClear = useCallback(
        (entry: MealEntry) => {
            if (!entry.planId) return;
            clear.plan = Guid.parse(entry.planId);
            void run(() => clear.execute(), strings.kitchen.plan.clearFailed);
        },
        [clear, run]
    );

    const openSheet = useCallback((next: OpenSheet) => {
        setError(undefined);
        setSheet(next);
    }, []);

    const closeSheet = useCallback(() => {
        setError(undefined);
        setSheet(undefined);
    }, []);

    const step = useCallback(
        (direction: -1 | 1) => {
            const target = weekAway(week, direction);
            if (target) setAnchor(target);
        },
        [week]
    );

    const dayLabel = (day: MealDay): string =>
        `${formatWeekday(day.date, locale)} ${formatDayAndMonth(day.date, locale)}`;

    return (
        <>
            <MealWeekView
                hasNoAnswer={reach === 'unreachable'}
                onTryAgain={tryAgain}
                days={days}
                strip={strip}
                tonight={<TonightPanel onPlanned={reread} />}
                from={toDateParts(week?.from)}
                to={toDateParts(week?.to)}
                locale={locale}
                surface={surface}
                focusedDay={focusedDayOf(days, chosenDay)}
                onFocusDay={key => setChosenDay(key)}
                loading={loading}
                canAuthor={canAuthor}
                onPreviousWeek={() => step(-1)}
                onNextWeek={() => step(1)}
                onThisWeek={() => setAnchor(undefined)}
                showBackToThisWeek={anchor !== undefined}
                onOpenPlan={(_day, entry) => openSheet({ kind: 'entry', entry })}
                onPlanOn={day => openSheet({ kind: 'plan', day })}
                onWriteUpOn={day => openSheet({ kind: 'make', day })}
                error={sheet ? undefined : error}
            />

            <DishPickerSheet
                open={sheet?.kind === 'plan'}
                onClose={closeSheet}
                title={strings.kitchen.plan.add}
                subtitle={sheet?.kind === 'plan' ? dayLabel(sheet.day) : undefined}
                fieldLabel={strings.kitchen.plan.chooseDish}
                confirmLabel={strings.kitchen.plan.add}
                dishes={dishes}
                busy={busy}
                error={sheet?.kind === 'plan' ? error : undefined}
                onConfirm={dishId => sheet?.kind === 'plan' && onPlan(sheet.day, dishId)}
            />

            <DishPickerSheet
                open={sheet?.kind === 'make'}
                onClose={closeSheet}
                title={strings.kitchen.make.writeUp}
                subtitle={sheet?.kind === 'make' ? dayLabel(sheet.day) : undefined}
                fieldLabel={strings.kitchen.make.chooseDish}
                confirmLabel={strings.kitchen.make.save}
                dishes={dishes}
                busy={busy}
                error={sheet?.kind === 'make' ? error : undefined}
                onConfirm={dishId => sheet?.kind === 'make' && onMake(sheet.day, dishId)}
            />

            <PlannedEntrySheet
                open={sheet?.kind === 'entry'}
                onClose={closeSheet}
                entryName={sheet?.kind === 'entry' ? sheet.entry.name : undefined}
                days={days}
                locale={locale}
                busy={busy}
                error={sheet?.kind === 'entry' ? error : undefined}
                onMove={to => sheet?.kind === 'entry' && onMove(sheet.entry, to)}
                onClear={() => sheet?.kind === 'entry' && onClear(sheet.entry)}
            />
        </>
    );
};

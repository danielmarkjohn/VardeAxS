import { useCallback, useContext, useMemo, useState } from 'react';

import type { CommandResult } from '@cratis/arc/commands';
import { ArcContext } from '@cratis/arc.react';
import { Guid } from '@cratis/fundamentals';
import { useLocale } from 'Locales/useLocale';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { useQueryReach } from '../../useQueryReach';
import { useIdentity } from '../../Identity/IdentityContext';
import { Today as BalanceToday } from '../Balancing/Balancing';
import { Clear } from '../Clear/Clear';
import { DishPickerSheet } from '../DishPickerSheet';
import { addDays, daysInWeek, startOfWeek, toDateOnly, toDateParts, type DateParts } from '../kitchenDates';
import { Move } from '../Move/Move';
import { Plan } from '../Plan/Plan';
import { PlannedEntrySheet } from '../PlannedEntrySheet';
import { AllPlans } from './Planner';
import { AllDishes } from '../Registry/Registry';
import { Register } from '../Register/Register';
import { Tag } from '../Tag/Tag';
import { DishSheet, type DishRetagging } from './DishSheet';
import {
    plannerWeek,
    registryRowById,
    registryRows,
    type PlannerDay,
    type PlannerEntry,
} from './mealPlannerState';
import { MealPlannerView } from './MealPlannerView';
import { RegisterDishSheet, type DishRegistration } from './RegisterDishSheet';

/** Which sheet, if any, is up. */
type OpenSheet =
    /** Choosing a dish to plan on a day. */
    | { readonly kind: 'plan'; readonly day: PlannerDay }
    /** Moving or clearing a plan already on the calendar. */
    | { readonly kind: 'entry'; readonly entry: PlannerEntry }
    /** Looking at one dish out of the kitchen book. */
    | { readonly kind: 'dish'; readonly dishId: string }
    /** Writing a new dish into the book. */
    | { readonly kind: 'register' };

const browserToday = (): DateParts => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
};

const refusalOf = (result: CommandResult<unknown>, fallback: string): string =>
    commandProblemsOrFallback(
        result.validationResults.map(rejection => rejection.message),
        result.exceptionMessages,
        fallback
    )[0];

/**
 * Where the week's meals are planned, and where the kitchen book is kept.
 *
 * Mounted from `AppShell` at `/parent/kitchen`. Every command behind it is parents-only on the
 * server — the registry is what the household commits to shopping for — while every *query* is open
 * to the whole house, which is why the reading half of this module lives on `/house/meals` instead
 * and is not gated on being allowed to write.
 *
 * ── Why this screen reads `AllPlans` and not `KitchenWeek` ───────────────────────────────────────
 *
 * `AllPlans` and `AllDishes` are **observable**: they push over SSE, so an authoring screen re-draws
 * the moment a plan lands rather than waiting for a re-read that somebody has to remember to
 * arrange. The composed `KitchenWeek` the week view uses is a snapshot and would need one after
 * every command. The join those two need is in `mealPlannerState`, specified without a server.
 *
 * ⚠ **This paragraph used to say both observables came back empty, and that has not been true since
 * 2026-08-10.** `Planning/backlog/DEFECT-PLATFORM-observable-queries-return-nothing.md` opens with a
 * ✅: the driver was re-targeting away from the configured Mongo without `directConnection`, it was
 * root-caused and fixed, and `appsettings.Development.json` has set it ever since. Re-measured in a
 * browser on 2026-08-11 — this screen draws Taco, Kylling og ris, Fiskegrateng and the rest of the
 * week from `AllPlans`, over SSE, exactly as designed.
 *
 * The note is corrected rather than deleted because of what it cost while it stood: it was written
 * after the fix landed, four sibling screens carry the same sentence, and each of them was rewritten
 * to a snapshot query on the strength of it. A stale claim does not merely fail to help — it
 * manufactures work, and every instance of it reviews as correct because it matches the others.
 * Before believing any "currently broken" note in this tree, re-run it; it costs seconds.
 */
export const MealPlannerPage = () => {
    const { locale } = useLocale();
    // `useIdentity` rather than `useSignedInMember`: the only thing this screen wants the member for
    // is scoping a kept form draft, and "nobody is signed in" is a perfectly good answer to that —
    // it turns the draft off rather than throwing at a screen that otherwise works.
    const { member } = useIdentity();
    const { reconnectQueries } = useContext(ArcContext);

    const [anchor, setAnchor] = useState<DateParts | undefined>(undefined);
    const [sheet, setSheet] = useState<OpenSheet | undefined>(undefined);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | undefined>(undefined);
    /** Which attempt at reaching the house this is; see {@link useQueryReach}'s wait key. */
    const [attempt, setAttempt] = useState(0);

    const [plans] = AllPlans.use();
    const [dishes] = AllDishes.use();

    // The household's own day, from the server's clock. The browser's is only the fallback: a tablet
    // whose clock has drifted must not decide which columns are still plannable.
    const [balance] = BalanceToday.use();
    const today = toDateParts(balance.data?.on) ?? browserToday();

    const [plan] = Plan.use();
    const [move] = Move.use();
    const [clear] = Clear.use();
    const [register] = Register.use();
    const [tag] = Tag.use();

    const monday = anchor ?? startOfWeek(today);

    const registry = useMemo(() => registryRows(dishes.data, locale), [dishes.data, locale]);

    // Keyed on the two dates rather than on the objects, which `startOfWeek` and `toDateParts`
    // rebuild on every render even when the day they name has not moved.
    const mondayKey = `${monday.year}-${monday.month}-${monday.day}`;
    const todayKey = `${today.year}-${today.month}-${today.day}`;

    const days = useMemo(
        () => plannerWeek(plans.data, dishes.data, monday, today),
        [plans.data, dishes.data, mondayKey, todayKey]
    );

    const pickable = useMemo(
        () => registry.map(row => ({ id: row.id, name: row.name })),
        [registry]
    );

    const openSheet = useCallback((next: OpenSheet) => {
        setError(undefined);
        setSheet(next);
    }, []);

    const closeSheet = useCallback(() => {
        setError(undefined);
        setSheet(undefined);
    }, []);

    /**
     * Runs one command and renders whatever the server said.
     *
     * There is no re-read afterwards, and that is the point of the observable queries: `AllPlans` and
     * `AllDishes` push their own updates.
     */
    const run = useCallback(async (execute: () => Promise<CommandResult<unknown>>, fallback: string) => {
        setBusy(true);
        setError(undefined);

        const result = await execute();

        setBusy(false);

        if (!result.isSuccess) {
            setError(refusalOf(result, fallback));
            return;
        }

        setSheet(undefined);
    }, []);

    const onPlan = useCallback(
        (day: PlannerDay, dishId: string) => {
            plan.dish = Guid.parse(dishId);
            plan.on = toDateOnly(day.date);
            void run(() => plan.execute(), strings.kitchen.plan.failed);
        },
        [plan, run]
    );

    const onMove = useCallback(
        (entry: PlannerEntry, to: DateParts) => {
            move.plan = Guid.parse(entry.planId);
            move.on = toDateOnly(to);
            void run(() => move.execute(), strings.kitchen.plan.moveFailed);
        },
        [move, run]
    );

    const onClear = useCallback(
        (entry: PlannerEntry) => {
            clear.plan = Guid.parse(entry.planId);
            void run(() => clear.execute(), strings.kitchen.plan.clearFailed);
        },
        [clear, run]
    );

    const onRegister = useCallback(
        (registration: DishRegistration) => {
            register.name = registration.name;
            register.kind = registration.kind;
            register.ingredients = registration.ingredients;
            register.mainIngredients = registration.mainIngredients;
            register.diet = registration.diet;
            register.effort = registration.effort;
            register.attention = registration.attention;
            register.occasions = registration.occasions;
            void run(() => register.execute(), strings.kitchen.register.failed);
        },
        [register, run]
    );

    const onRetag = useCallback(
        (retagging: DishRetagging) => {
            // `Tag` replaces all five dimensions at once, never a delta — the sheet loaded the
            // dish's current tags for exactly this reason.
            tag.dish = Guid.parse(retagging.dishId);
            tag.mainIngredients = retagging.mainIngredients;
            tag.diet = retagging.diet;
            tag.effort = retagging.effort;
            tag.attention = retagging.attention;
            tag.occasions = retagging.occasions;
            void run(() => tag.execute(), strings.kitchen.register.failed);
        },
        [tag, run]
    );

    const step = (direction: -1 | 1) => setAnchor(addDays(monday, direction * daysInWeek));

    const openDish = registryRowById(registry, sheet?.kind === 'dish' ? sheet.dishId : undefined);

    /*
     * Both queries in one expression, because both ride the same SSE hub and a hub that is gone is
     * gone for both.
     *
     * ⚠ `plansHaveArrived` below is `!plans.isPerforming` with no latch, and that is safe **only**
     * because these are observables: `useObservableQuery` builds every delivered result with
     * `isPerforming: false` and there is no re-perform to set it true again, so the flag falls once
     * and stays down. A snapshot query would need `BoardPage`'s ref latch instead, because its
     * refresh raises `isPerforming` a second time and would blank a week that is already drawn.
     */
    const reach = useQueryReach(plans.isPerforming || dishes.isPerforming, undefined, attempt);

    // `reconnectQueries` is the only recovery an observable has — there is no re-perform to call. It
    // drops every subscription and re-subscribes through a fresh connection. `attempt` is what lets
    // the deadline start again; without it the notice would redraw the instant it was tapped.
    const tryAgain = () => {
        setAttempt(count => count + 1);
        reconnectQueries?.();
    };

    return (
        <>
            <MealPlannerView
                days={days}
                registry={registry}
                monday={monday}
                locale={locale}
                loadingRegistry={dishes.isPerforming}
                plansHaveArrived={!plans.isPerforming}
                hasNoAnswer={reach === 'unreachable'}
                onTryAgain={tryAgain}
                onPreviousWeek={() => step(-1)}
                onNextWeek={() => step(1)}
                onThisWeek={() => setAnchor(undefined)}
                showBackToThisWeek={anchor !== undefined}
                onOpenPlan={entry => openSheet({ kind: 'entry', entry })}
                onPlanOn={day => openSheet({ kind: 'plan', day })}
                onOpenDish={dish => openSheet({ kind: 'dish', dishId: dish.id })}
                onRegisterDish={() => openSheet({ kind: 'register' })}
                error={sheet ? undefined : error}
            />

            <DishPickerSheet
                open={sheet?.kind === 'plan'}
                onClose={closeSheet}
                title={strings.kitchen.plan.add}
                fieldLabel={strings.kitchen.plan.chooseDish}
                confirmLabel={strings.kitchen.plan.add}
                dishes={pickable}
                busy={busy}
                error={sheet?.kind === 'plan' ? error : undefined}
                onConfirm={dishId => sheet?.kind === 'plan' && onPlan(sheet.day, dishId)}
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

            <DishSheet
                open={sheet?.kind === 'dish'}
                onClose={closeSheet}
                dish={openDish}
                busy={busy}
                error={sheet?.kind === 'dish' ? error : undefined}
                onRetag={onRetag}
            />

            <RegisterDishSheet
                open={sheet?.kind === 'register'}
                memberId={member?.memberId.toString() ?? ''}
                onClose={closeSheet}
                busy={busy}
                error={sheet?.kind === 'register' ? error : undefined}
                onRegister={onRegister}
            />
        </>
    );
};

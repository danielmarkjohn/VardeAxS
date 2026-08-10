import { useCallback, useMemo, useState } from 'react';

import { Guid } from '@cratis/fundamentals';
import strings from 'Strings';

import { isParent } from '../../appShellState';
import { commandProblemsOrFallback } from '../../commandProblems';
import { useIdentity } from '../../Identity/IdentityContext';
import { Plan } from '../Plan/Plan';
import { WhatMakesItself } from './Tonight';
import { TonightView } from './TonightView';
import { tonightShortlistOf, type TonightRow } from './tonightState';

/** Props for {@link TonightPanel}. */
export interface TonightPanelProps {
    /**
     * Called once a dish has gone on tonight's calendar.
     *
     * The meal week below this panel is drawn from snapshot queries that do not push, so the screen
     * that shows the result of the tap has to be told to re-read. The panel does not re-read itself:
     * planning is not making, so nothing about the shortlist has changed.
     */
    onPlanned?: () => void | Promise<void>;
}

/**
 * What the household could have tonight without anybody standing over it.
 *
 * Drawn at the top of `/house/meals`, and readable by everybody. The tag it filters on —
 * `Attention.MakesItself` — is described in the registry as *the single most useful tag on a
 * weekday*, and until now nothing asked it: the module built the answer and never put the question
 * in front of anybody.
 *
 * ── Why a panel here rather than a screen of its own ─────────────────────────────────────────────
 *
 * A tired parent does not navigate. `/house/meals` is where they already are at half past five, it
 * is the screen whose today-column has just told them nothing is planned, and this is the answer to
 * exactly that. A ninth pill in `houseShellState` would have to sit near the front of a row that
 * already wraps — displacing Routines, the one screen a seven-year-old opens by herself every
 * morning — and it would still only be reached by somebody who knew it existed.
 *
 * The counter-case is `UsuallyPage`, which moved *out* of this screen and onto its own route for
 * good reasons: the week and the household's history with a dish are two questions, and the second
 * was arriving unasked underneath the first. It does not apply here. "What do we usually have at
 * Christmas" is asked a handful of times a year; "what can we eat tonight" is the same question
 * `/house/meals` is opened to answer, on the same day, and it goes *above* the week rather than
 * under it.
 *
 * ── Where "tonight" comes from ───────────────────────────────────────────────────────────────────
 *
 * `DinnerTonight.on` — the server's own day, resolved through `IHouseholdClock` in the household's
 * time zone — and it is what the `Plan` command is given. There is deliberately no browser fallback:
 * a tablet whose clock had drifted past midnight would otherwise plan tonight's dinner for
 * yesterday, and `PlanValidator` would refuse it with a message about a day that has gone, which is
 * true and completely baffling. No day, no tap.
 */
export const TonightPanel = ({ onPlanned }: TonightPanelProps) => {
    const { member } = useIdentity();
    const canPlan = isParent(member?.role);

    const [tonight] = WhatMakesItself.use();
    const [plan] = Plan.use();

    const [busyDishId, setBusyDishId] = useState<string | undefined>(undefined);
    const [plannedName, setPlannedName] = useState<string | undefined>(undefined);
    const [error, setError] = useState<string | undefined>(undefined);

    const shortlist = useMemo(() => tonightShortlistOf(tonight.data), [tonight.data]);
    const on = tonight.data?.on;

    const onPlanRow = useCallback(
        async (row: TonightRow) => {
            if (!on) return;

            setBusyDishId(row.dishId);
            setPlannedName(undefined);
            setError(undefined);

            plan.dish = Guid.parse(row.dishId);
            plan.on = on;

            const result = await plan.execute();

            setBusyDishId(undefined);

            if (!result.isSuccess) {
                // Whatever the server said, in the language it said it in. `Plan_DayHasGone` and the
                // rest arrive already localized.
                setError(
                    commandProblemsOrFallback(
                        result.validationResults.map(rejection => rejection.message),
                        result.exceptionMessages,
                        strings.kitchen.tonight.failed
                    )[0]
                );
                return;
            }

            setPlannedName(row.name);
            await onPlanned?.();
        },
        [on, plan, onPlanned]
    );

    return (
        <TonightView
            shortlist={shortlist}
            canPlan={canPlan}
            busyDishId={busyDishId}
            plannedName={plannedName}
            error={error}
            onPlan={row => void onPlanRow(row)}
        />
    );
};

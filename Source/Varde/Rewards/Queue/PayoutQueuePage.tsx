import { Guid } from '@cratis/fundamentals';
import { useCallback, useState } from 'react';

import { useLocale } from 'Locales/useLocale';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { PayOut } from '../PayOut/PayOut';
import { Outstanding } from './Queue';
import { PayoutQueueView } from './PayoutQueueView';
import {
    accountFor,
    classifySettlement,
    paydayPlan,
    type PaydayLine,
    type PaydaySettlement,
    type SettlementChoice,
} from './payoutQueueState';

/**
 * Payday — the container.
 *
 * `Outstanding` is a snapshot query rather than an observable one, so settling has to ask for it
 * again. That refresh is what makes a settled row leave the list, and it is deliberately the ONLY
 * thing that removes one: nothing is hidden optimistically, because a row that vanishes and comes
 * back is worse than one that took half a second to go. It is also half of the guarantee that a
 * retry cannot double-record — see `retryable` — because the amounts a second attempt would send are
 * re-read from the server rather than left over from before.
 */
export const PayoutQueuePage = () => {
    const [result, refresh] = Outstanding.use();
    const [payOut] = PayOut.use();
    const { locale } = useLocale();

    const [amounts, setAmounts] = useState<Record<string, number>>({});
    const [choices, setChoices] = useState<Record<string, SettlementChoice>>({});
    const [settlingMemberId, setSettlingMemberId] = useState<string | undefined>(undefined);
    const [settlements, setSettlements] = useState<readonly PaydaySettlement[]>([]);
    const [isSettling, setIsSettling] = useState(false);

    const entries = result.data;
    const plan = paydayPlan(entries, amounts, choices);

    const settle = useCallback(
        async (lines: readonly PaydayLine[]) => {
            setIsSettling(true);
            setSettlements([]);

            const attempted: PaydaySettlement[] = [];

            // ⚠ STRICTLY SEQUENTIAL, AND `Promise.all` HERE WOULD BE A DEFECT, NOT A SPEEDUP.
            //
            // `PayOut.use()` hands back ONE memoized command instance for the life of the component,
            // and `execute()` reads the properties off that instance when it builds the request body.
            // Firing four of these concurrently means all four writes land on the same object before
            // any of them serializes, so every request in the batch carries the LAST member's id and
            // amount. Four children would become four settlements on one child. That is not an
            // unlikely race — it is the deterministic outcome.
            //
            // Awaiting one at a time also gives the parent an order they can read the report against,
            // and it is why `paydayPlan` is built in row order.
            for (const line of lines) {
                setSettlingMemberId(line.memberId);

                // Every property, every iteration, after a clear. The instance is shared across the
                // whole loop, so anything left over from the previous member is a wrong payment
                // rather than a compile error.
                payOut.clear();
                payOut.memberId = Guid.parse(line.memberId);
                payOut.amount = line.amount;
                // Set every iteration, like the other two. A kind left over from the previous member
                // would record a settlement the parent did not describe — and unlike a wrong amount,
                // nothing on the screen afterwards would show it.
                payOut.kind = line.kind;

                const commandResult = await payOut.execute();

                attempted.push({
                    ...line,
                    outcome: classifySettlement(commandResult),
                    // The server's own words, already localized. Never reworded or reclassified here.
                    problems: commandResult.isSuccess
                        ? []
                        : commandProblemsOrFallback(
                              commandResult.validationResults.map(validation => validation.message),
                              commandResult.exceptionMessages,
                              strings.parent.shared.failed
                          ),
                });

                // Published per member rather than at the end, so the rows fill in as the batch walks
                // down them and a parent watching knows how far it got if they close the tab.
                setSettlements([...attempted]);
            }

            setSettlingMemberId(undefined);
            payOut.clear();
            setIsSettling(false);

            // Whatever landed is now reflected in the balances a retry would be planned against.
            await refresh();
        },
        [payOut, refresh]
    );

    return (
        <PayoutQueueView
            entries={entries}
            locale={locale}
            isLoading={result.isPerforming}
            amounts={amounts}
            choices={choices}
            plan={plan}
            account={accountFor(settlements)}
            settlements={settlements}
            isSettling={isSettling}
            settlingMemberId={settlingMemberId}
            onAmountChange={(memberId, amount) =>
                setAmounts(current => ({ ...current, [memberId]: amount }))
            }
            onChoiceChange={(memberId, choice) =>
                setChoices(current => ({ ...current, [memberId]: choice }))
            }
            onSettle={lines => void settle(lines)}
        />
    );
};

import { Guid } from '@cratis/fundamentals';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NoAnswerNotice, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';

import { useLocale } from 'Locales/useLocale';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { useQueryReach } from '../../useQueryReach';
import { Grant } from '../Grant/Grant';
import { LedgerSheet } from '../Ledger/LedgerSheet';
import { PayOut } from '../PayOut/PayOut';
import { Outstanding, type PayoutQueueEntry } from './Queue';
import { PayoutQueueView } from './PayoutQueueView';
import {
    accountFor,
    classifySettlement,
    paydayPlan,
    pendingSettlementReconciliations,
    settlementPlanIsActionable,
    unreconciledSettlements,
    type PaydayLine,
    type PaydaySettlement,
    type PendingSettlementReconciliation,
    type SettlementChoice,
} from './payoutQueueState';

const reconciliationStorageKey = 'varde:pending-payout-reconciliation';

const readPendingReconciliations = (): PendingSettlementReconciliation[] => {
    try {
        return JSON.parse(
            window.localStorage.getItem(reconciliationStorageKey) ?? '[]',
        ) as PendingSettlementReconciliation[];
    } catch {
        return [];
    }
};

const rememberPendingReconciliations = (
    pending: readonly PendingSettlementReconciliation[],
): void => {
    if (pending.length === 0) {
        window.localStorage.removeItem(reconciliationStorageKey);
    } else {
        window.localStorage.setItem(reconciliationStorageKey, JSON.stringify(pending));
    }
};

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
    const { surface } = useSurfaceMode();
    const [result, refresh] = Outstanding.use();
    const [payOut] = PayOut.use();
    const [grant] = Grant.use();
    const { locale } = useLocale();

    const [amounts, setAmounts] = useState<Record<string, number>>({});
    const [choices, setChoices] = useState<Record<string, SettlementChoice>>({});
    const [settlingMemberId, setSettlingMemberId] = useState<string | undefined>(
        undefined,
    );
    const [settlements, setSettlements] = useState<readonly PaydaySettlement[]>([]);
    const [isSettling, setIsSettling] = useState(false);
    const [pendingReconciliations, setPendingReconciliations] = useState(
        readPendingReconciliations,
    );
    const [grantingClaimId, setGrantingClaimId] = useState<string | undefined>(undefined);
    const [grantProblems, setGrantProblems] = useState<Record<string, readonly string[]>>(
        {},
    );
    const [ledgerFor, setLedgerFor] = useState<PayoutQueueEntry | undefined>(undefined);
    const [attempt, setAttempt] = useState(0);
    const [isRetrying, setIsRetrying] = useState(false);
    const lastEntries = useRef(result.data);

    if (result.isReady && result.isSuccess) {
        lastEntries.current = result.data;
    }

    const entries = result.isSuccess ? result.data : lastEntries.current;
    const plan = paydayPlan(entries, amounts, choices);
    const reach = useQueryReach(result.isPerforming || isRetrying, undefined, attempt);
    const failed = !isRetrying && result.isReady && !result.isSuccess;
    const unreachable = failed || reach === 'unreachable';
    const canSettle = settlementPlanIsActionable(
        unreachable,
        result.isPerforming || isRetrying,
        pendingReconciliations.length > 0,
    );

    useEffect(() => {
        if (
            pendingReconciliations.length === 0 ||
            !result.isReady ||
            !result.isSuccess ||
            result.isPerforming
        ) {
            return;
        }

        const remaining = unreconciledSettlements(pendingReconciliations, result.data);
        if (remaining.length !== pendingReconciliations.length) {
            rememberPendingReconciliations(remaining);
            setPendingReconciliations(remaining);
        }
    }, [pendingReconciliations, result]);
    const onTryAgain = useCallback(() => {
        setAttempt((previous) => previous + 1);
        setIsRetrying(true);
        void refresh().finally(() => setIsRetrying(false));
    }, [refresh]);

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
                              commandResult.validationResults.map(
                                  (validation) => validation.message,
                              ),
                              commandResult.exceptionMessages,
                              strings.parent.shared.failed,
                          ),
                });

                // Published per member rather than at the end, so the rows fill in as the batch walks
                // down them and a parent watching knows how far it got if they close the tab.
                setSettlements([...attempted]);
            }

            setSettlingMemberId(undefined);
            payOut.clear();
            const pending = pendingSettlementReconciliations(attempted, entries);
            if (pending.length > 0) {
                setPendingReconciliations((current) => {
                    const members = new Set(pending.map((marker) => marker.memberId));
                    const next = [
                        ...current.filter((marker) => !members.has(marker.memberId)),
                        ...pending,
                    ];
                    rememberPendingReconciliations(next);
                    return next;
                });
            }
            setIsSettling(false);

            // Whatever landed must be reflected in a fresh successful queue answer before retained
            // rows become actionable again. A failed refresh leaves the evidence visible and the
            // stale plan locked rather than offering the same physical partial settlement twice.
            await refresh();
        },
        [entries, payOut, refresh],
    );

    const fulfill = useCallback(
        async (memberId: string, claimId: string) => {
            if (grantingClaimId) return;

            setGrantingClaimId(claimId);
            setGrantProblems((current) => ({ ...current, [claimId]: [] }));
            grant.clear();
            grant.memberId = Guid.parse(memberId);
            grant.claimId = Guid.parse(claimId);
            const commandResult = await grant.execute();
            setGrantingClaimId(undefined);

            if (!commandResult.isSuccess) {
                setGrantProblems((current) => ({
                    ...current,
                    [claimId]: commandProblemsOrFallback(
                        commandResult.validationResults.map(
                            (validation) => validation.message,
                        ),
                        commandResult.exceptionMessages,
                        strings.rewards.payday.promises.failed,
                    ),
                }));
                return;
            }

            grant.clear();
            await refresh();
        },
        [grant, grantingClaimId, refresh],
    );

    if (unreachable && entries.length === 0) {
        return <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />;
    }

    return (
        <>
            {unreachable && <NoAnswerNotice stale onTryAgain={onTryAgain} />}
            <PayoutQueueView
                entries={entries}
                locale={locale}
                isLoading={reach === 'waiting'}
                canSettle={canSettle}
                amounts={amounts}
                choices={choices}
                plan={plan}
                account={accountFor(settlements)}
                settlements={settlements}
                isSettling={isSettling}
                settlingMemberId={settlingMemberId}
                grantingClaimId={grantingClaimId}
                grantProblems={grantProblems}
                onAmountChange={(memberId, amount) =>
                    setAmounts((current) => ({ ...current, [memberId]: amount }))
                }
                onChoiceChange={(memberId, choice) =>
                    setChoices((current) => ({ ...current, [memberId]: choice }))
                }
                onSettle={(lines) => void settle(lines)}
                onGrant={(memberId, claimId) => void fulfill(memberId, claimId)}
                onLedger={setLedgerFor}
            />

            {ledgerFor && (
                <LedgerSheet
                    open
                    memberId={ledgerFor.memberId}
                    name={ledgerFor.name}
                    onClose={() => setLedgerFor(undefined)}
                />
            )}
        </>
    );
};

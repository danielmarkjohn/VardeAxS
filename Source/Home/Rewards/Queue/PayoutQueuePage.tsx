import { Guid } from '@cratis/fundamentals';
import { useCallback, useMemo, useState } from 'react';

import { useLocale } from 'Locales/useLocale';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { PayOut } from '../PayOut/PayOut';
import { Outstanding } from './Queue';
import { PayoutQueueView } from './PayoutQueueView';
import type { DateParts } from './payoutQueueState';

/** Today, in the browser's own zone — which on a household LAN is the household's zone. */
const todayParts = (): DateParts => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
};

/**
 * The payout queue container.
 *
 * `Outstanding` is a snapshot query rather than an observable one — the balance is derived from
 * standings at query time — so settling has to ask for it again. That refresh is what makes the
 * settled row leave the list, and it is deliberately the ONLY thing that removes a row: nothing is
 * hidden optimistically, because a row that vanishes and comes back is worse than one that took
 * half a second to go.
 */
export const PayoutQueuePage = () => {
    const [result, refresh] = Outstanding.use();
    const [payOut] = PayOut.use();
    const { locale } = useLocale();

    const [settlingMemberId, setSettlingMemberId] = useState<string | undefined>(undefined);
    const [problems, setProblems] = useState<Record<string, string[]>>({});

    // Pinned for the lifetime of the screen. A parent settling at 23:59 should not have every "since
    // Tuesday" shift under their finger at midnight.
    const today = useMemo(todayParts, []);

    const settle = useCallback(
        async (memberId: string, amount: number) => {
            setSettlingMemberId(memberId);
            setProblems(current => ({ ...current, [memberId]: [] }));

            payOut.memberId = Guid.parse(memberId);
            payOut.amount = amount;

            const commandResult = await payOut.execute();
            setSettlingMemberId(undefined);

            if (commandResult.isSuccess) {
                payOut.clear();
                await refresh();
                return;
            }

            // The server's messages, in the household's language, straight onto the field that
            // caused them. `PayOutValidator` is the only thing that knows whether an amount is
            // acceptable, and it says so in words a parent can act on.
            setProblems(current => ({
                ...current,
                [memberId]: commandProblemsOrFallback(
                    commandResult.validationResults.map(validation => validation.message),
                    commandResult.exceptionMessages,
                    strings.parent.shared.failed
                ),
            }));
        },
        [payOut, refresh]
    );

    return (
        <PayoutQueueView
            entries={result.data}
            today={today}
            locale={locale}
            isLoading={result.isPerforming}
            settlingMemberId={settlingMemberId}
            problems={problems}
            onSettle={(memberId, amount) => void settle(memberId, amount)}
        />
    );
};

import { useCallback, useEffect, useRef, useState } from 'react';

import type { Guid } from '@cratis/fundamentals';
import {
    Button,
    Card,
    Chip,
    CoinAmount,
    EmptyState,
    NoAnswerNotice,
    PlainList,
    Sheet,
} from 'Components';
import { formatDay } from 'Locales/dates';
import { useLocale } from 'Locales/useLocale';
import strings, { format } from 'Strings';

import { useQueryReach } from '../../useQueryReach';
import { ForMember, type LedgerEntry } from './Ledger';
import { LedgerEntryKind } from './LedgerEntryKind';

/** Props for {@link LedgerSheet}. */
export interface LedgerSheetProps {
    /** Whether the history is open. */
    readonly open: boolean;
    /** The member whose history to read. */
    readonly memberId: Guid;
    /** What that member is shown as. */
    readonly name: string;
    /** Closes the history. */
    readonly onClose: () => void;
}

const kindLabel = (kind: LedgerEntryKind): string => {
    const copy = strings.rewards.ledger.kind;
    switch (kind) {
        case LedgerEntryKind.earned:
            return copy.earned;
        case LedgerEntryKind.claimed:
            return copy.claimed;
        case LedgerEntryKind.settled:
            return copy.settled;
        case LedgerEntryKind.none:
        default:
            return copy.other;
    }
};

/** A member's reward history as rows and running balances, never a chart. */
export const LedgerSheet = ({ open, memberId, name, onClose }: LedgerSheetProps) => {
    const { locale } = useLocale();
    const [result, refresh] = ForMember.when(open).use(open ? { memberId } : undefined);
    const [attempt, setAttempt] = useState(0);
    const lastEntries = useRef<readonly LedgerEntry[]>([]);
    const answered = useRef(false);
    const memberKey = memberId.toString();

    useEffect(() => {
        lastEntries.current = [];
        answered.current = false;
        setAttempt(0);
    }, [memberKey]);

    if (result.isReady && result.isSuccess && Array.isArray(result.data?.entries)) {
        lastEntries.current = result.data.entries;
        answered.current = true;
    }

    const entries =
        result.isSuccess && Array.isArray(result.data?.entries)
            ? result.data.entries
            : lastEntries.current;
    const waiting = open && !answered.current && result.isPerforming;
    const reach = useQueryReach(waiting, undefined, `${memberKey}:${attempt}`);
    const failed = open && result.isReady && !result.isSuccess;
    const unreachable = failed || reach === 'unreachable';

    const onTryAgain = useCallback(() => {
        setAttempt((current) => current + 1);
        void refresh({ memberId });
    }, [memberId, refresh]);

    const copy = strings.rewards.ledger;

    return (
        <Sheet
            open={open}
            onClose={onClose}
            title={copy.title}
            subtitle={name}
            footer={
                <Button variant='ghost' size='lg' block onClick={onClose}>
                    {strings.common.close}
                </Button>
            }
        >
            <div className='flex flex-col gap-4'>
                {unreachable && (
                    <NoAnswerNotice stale={entries.length > 0} onTryAgain={onTryAgain} />
                )}

                {waiting && entries.length === 0 && (
                    <EmptyState icon='clock' title={strings.app.loading} />
                )}

                {!waiting && !unreachable && entries.length === 0 && (
                    <EmptyState
                        icon='coin'
                        title={copy.empty.title}
                        description={copy.empty.description}
                    />
                )}

                {entries.length > 0 && (
                    <PlainList className='flex flex-col gap-3' ariaLabel={copy.title}>
                        {entries.map((entry, index) => (
                            <li
                                key={`${entry.on?.toString() ?? ''}-${entry.kind}-${index}`}
                            >
                                <Card padding='md' className='flex flex-col gap-3'>
                                    <div className='flex flex-wrap items-center justify-between gap-3'>
                                        <div className='flex min-w-0 flex-col gap-1'>
                                            <span className='text-home-body font-semibold text-home-text-primary'>
                                                {entry.title || kindLabel(entry.kind)}
                                            </span>
                                            <span className='text-home-caption text-home-text-tertiary'>
                                                {formatDay(entry.on, locale)}
                                            </span>
                                        </div>
                                        <Chip tone='neutral'>
                                            {kindLabel(entry.kind)}
                                        </Chip>
                                    </div>

                                    <div className='flex flex-wrap items-baseline justify-between gap-3'>
                                        <CoinAmount
                                            amount={entry.change}
                                            tone={entry.change >= 0 ? 'coin' : 'plain'}
                                            size='md'
                                            signed
                                        />
                                        <span className='text-home-body-s text-home-text-secondary'>
                                            {format(copy.balanceAfter, {
                                                amount: entry.runningBalance,
                                            })}
                                        </span>
                                    </div>
                                </Card>
                            </li>
                        ))}
                    </PlainList>
                )}
            </div>
        </Sheet>
    );
};

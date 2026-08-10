import { useEffect, useState } from 'react';

import {
    Avatar,
    Button,
    Card,
    cn,
    CoinAmount,
    EmptyState,
    errorText,
    Field,
    helperText,
    Icon,
    NumberInput,
    PageHeader,
    PlainList,
    Toolbar,
} from 'Components';
import strings, { format, type Locale } from 'Strings';

import type { PayoutQueueEntry } from './Queue';
import {
    breakdownExplainsBalance,
    clampSettlement,
    defaultSettlement,
    formatDay,
    outstandingFor,
    totalOutstanding,
} from './payoutQueueState';

/** Props for {@link PayoutQueueView}. */
export interface PayoutQueueViewProps {
    /** The queue, longest wait first. The server orders it; this view never re-sorts. */
    entries: readonly PayoutQueueEntry[];
    /** The language being rendered, for date formatting. */
    locale: Locale;
    /** The query has not answered yet. */
    isLoading: boolean;
    /** The member whose settlement is in flight, if any. */
    settlingMemberId?: string;
    /** Server messages per member id, from a settlement that came back refused. */
    problems: Readonly<Record<string, readonly string[]>>;
    /** Records that money changed hands. */
    onSettle: (memberId: string, amount: number) => void;
}

const countOfChores = (count: number): string =>
    count === 1
        ? strings.parent.payouts.choresOne
        : format(strings.parent.payouts.choresMany, { count });

/**
 * One member's row: who, how long, how much, what it is made of, and one button.
 *
 * Grouped per member with a single button, never one row per completion. A parent hands over one
 * coin, not four — and a queue that asks them to confirm each chore separately turns a
 * fifteen-second job into four.
 */
const QueueRow = ({
    entry,
    locale,
    isSettling,
    problems,
    onSettle,
}: {
    entry: PayoutQueueEntry;
    locale: Locale;
    isSettling: boolean;
    problems: readonly string[];
    onSettle: (memberId: string, amount: number) => void;
}) => {
    const p = strings.parent.payouts;
    const memberId = String(entry.memberId);
    const [amount, setAmount] = useState(() => defaultSettlement(entry));
    const [showBreakdown, setShowBreakdown] = useState(false);

    // Re-seed when the balance itself moves — a partial settlement leaves the row in place with a
    // smaller balance, and a field still holding the old number would offer to overpay.
    useEffect(() => {
        setAmount(defaultSettlement(entry));
    }, [entry.owed]);

    const since = formatDay(entry.oldestUnsettledOn, locale);
    const explains = breakdownExplainsBalance(entry);

    // The completion log is a second read model and can lag behind the balance, so the itemisation
    // may simply not be there for a member who is genuinely owed money.
    const unsettled = entry.unsettled ?? [];
    const owed = outstandingFor(entry);

    return (
        <Card padding='md' className='flex flex-col gap-4'>
            <div className='flex flex-wrap items-center justify-between gap-4'>
                <div className='flex min-w-0 items-center gap-4'>
                    <Avatar
                        name={entry.name}
                        avatar={entry.avatar}
                        seed={memberId}
                        size='md'
                    />
                    <div className='min-w-0'>
                        <p className='truncate text-home-body-l font-bold text-home-text-primary'>
                            {entry.name}
                        </p>
                        <p className='text-home-body-s text-home-text-secondary'>
                            {unsettled.length > 0 && countOfChores(unsettled.length)}
                            {unsettled.length > 0 && since && ' · '}
                            {since && format(p.waitingSince, { date: since })}
                        </p>
                    </div>
                </div>

                {/* Dashed gold, never solid: the app does not pretend the money has moved yet. */}
                <CoinAmount amount={owed} tone='pending' size='xl' />
            </div>

            {unsettled.length > 0 && (
                <div className='flex flex-col gap-2'>
                    <button
                        type='button'
                        aria-expanded={showBreakdown}
                        onClick={() => setShowBreakdown(current => !current)}
                        className={cn(
                            'inline-flex min-h-tap w-fit items-center gap-2 rounded-home-md px-2',
                            'text-home-body-s font-semibold text-home-primary-700',
                            'cursor-pointer hover:bg-home-primary-50 home-focus-ring'
                        )}
                    >
                        <Icon
                            name='chevron-down'
                            size={18}
                            className={cn(
                                'transition-transform duration-[var(--home-duration-fast)]',
                                showBreakdown && 'rotate-180'
                            )}
                        />
                        {showBreakdown ? p.hideBreakdown : p.showBreakdown}
                    </button>

                    {showBreakdown && (
                        <div className='rounded-home-lg bg-home-subtle px-4 py-3'>
                            <p className='sr-only'>{p.breakdownHeading}</p>
                            <PlainList className='flex flex-col gap-2'>
                                {unsettled.map((completion, index) => (
                                    <li
                                        key={`${completion.title}-${index}`}
                                        className='flex flex-wrap items-baseline justify-between gap-3'
                                    >
                                        <span className='min-w-0 text-home-body-s text-home-text-primary'>
                                            {completion.title}
                                        </span>
                                        <span className='flex items-baseline gap-4'>
                                            <span className='text-home-caption text-home-text-tertiary'>
                                                {formatDay(completion.completedOn, locale)}
                                            </span>
                                            <CoinAmount
                                                amount={completion.reward}
                                                tone='plain'
                                                size='sm'
                                                showIcon={false}
                                            />
                                        </span>
                                    </li>
                                ))}
                            </PlainList>

                            {!explains && <p className={cn(helperText, 'mt-3')}>{p.breakdownMissing}</p>}
                        </div>
                    )}
                </div>
            )}

            {unsettled.length === 0 && <p className={helperText}>{p.breakdownMissing}</p>}

            <div className='flex flex-wrap items-end justify-between gap-4'>
                <Field
                    label={p.amountLabel}
                    description={p.amountHelp}
                    className='min-w-[14rem] flex-1'
                >
                    {({ id }) => (
                        <NumberInput
                            id={id}
                            value={amount}
                            onChange={value => setAmount(clampSettlement(value, owed))}
                            min={0}
                            max={owed}
                            suffix={` ${strings.common.kroner}`}
                            disabled={isSettling}
                            invalid={problems.length > 0}
                            className='max-w-[14rem]'
                        />
                    )}
                </Field>

                <Button
                    variant='primary'
                    size='lg'
                    iconLeft='hand-coins'
                    loading={isSettling}
                    onClick={() => onSettle(memberId, amount)}
                >
                    {isSettling ? p.settling : p.handOver}
                </Button>
            </div>

            {problems.length > 0 && (
                <div role='alert' className='flex flex-col gap-1'>
                    {problems.map(problem => (
                        <p key={problem} className={errorText}>
                            {problem}
                        </p>
                    ))}
                </div>
            )}
        </Card>
    );
};

/**
 * The payout queue.
 *
 * The screen the whole money mechanic exists for. Varde never moves money: a completed paid job
 * becomes a debt, and this list is the only thing standing between a child earning something and
 * actually receiving it. If it is not in front of a parent, the promise quietly breaks.
 *
 * The tone is factual throughout. It is a list of what is owed — never a reminder, never a nudge,
 * never a count of how late anybody is.
 */
export const PayoutQueueView = ({
    entries,
    locale,
    isLoading,
    settlingMemberId,
    problems,
    onSettle,
}: PayoutQueueViewProps) => {
    const p = strings.parent.payouts;
    const total = totalOutstanding(entries);

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader title={p.title} subtitle={p.subtitle} />

            {entries.length > 0 && (
                <Toolbar ariaLabel={p.totalOwed}>
                    <span className='text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary'>
                        {p.totalOwed}
                    </span>
                    <CoinAmount amount={total} tone='pending' size='lg' />
                </Toolbar>
            )}

            {isLoading && entries.length === 0 && (
                <EmptyState icon='clock' title={strings.parent.shared.loading} />
            )}

            {!isLoading && entries.length === 0 && (
                <EmptyState
                    icon='check-circle'
                    tone='celebrate'
                    title={p.empty.title}
                    description={p.empty.description}
                />
            )}

            {entries.map(entry => {
                const memberId = String(entry.memberId);
                return (
                    <QueueRow
                        key={memberId}
                        entry={entry}
                        locale={locale}
                        isSettling={settlingMemberId === memberId}
                        problems={problems[memberId] ?? []}
                        onSettle={onSettle}
                    />
                );
            })}
        </div>
    );
};

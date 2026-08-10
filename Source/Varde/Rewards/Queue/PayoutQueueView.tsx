import { useState } from 'react';

import {
    Avatar,
    Button,
    Card,
    Chip,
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
    paydayOrder,
    totalOutstanding,
    type PaydayAccount,
    type PaydayLine,
    type PaydaySettlement,
    type SettlementOutcome,
} from './payoutQueueState';

/** Props for {@link PayoutQueueView}. */
export interface PayoutQueueViewProps {
    /** The queue, in the order the server sent it. This view never re-sorts — see `paydayOrder`. */
    entries: readonly PayoutQueueEntry[];
    /** The language being rendered, for date formatting. */
    locale: Locale;
    /** The query has not answered yet. */
    isLoading: boolean;
    /** What the parent has typed per member id. An absent entry means the whole balance. */
    amounts: Readonly<Record<string, number>>;
    /** Who today's payday covers and for how much, in row order. */
    plan: readonly PaydayLine[];
    /** What became of the last batch. */
    account: PaydayAccount;
    /** Each member attempted in the last batch, in the order they were attempted. */
    settlements: readonly PaydaySettlement[];
    /** A batch is walking down the list right now. */
    isSettling: boolean;
    /** The member whose settlement is in flight, if any. */
    settlingMemberId?: string;
    /** A parent changed what they are handing over to one member. */
    onAmountChange: (memberId: string, amount: number) => void;
    /** Records what a parent says they handed over, one member at a time, in the given order. */
    onSettle: (lines: readonly PaydayLine[]) => void;
}

const countOfChores = (count: number): string =>
    count === 1
        ? strings.parent.payouts.choresOne
        : format(strings.parent.payouts.choresMany, { count });

const outcomeTone = (outcome: SettlementOutcome) =>
    outcome === 'recorded' ? 'done' : outcome === 'refused' ? 'overdue' : 'locked';

const outcomeIcon = (outcome: SettlementOutcome) =>
    outcome === 'recorded' ? 'check-circle' : outcome === 'refused' ? 'bell' : 'clock';

/**
 * One member's row: who, how long, how much, what it is made of, and what a parent is handing over.
 *
 * Grouped per member, never one row per completion — a parent hands over one coin, not four. There is
 * no per-row confirm any more: payday is one act, and a screen offering both a row button and a batch
 * button teaches that they are different things, which invites settling one at a time out of habit.
 * That habit is the thing this screen exists to replace. Clearing the amount to nothing is how one
 * member is left out.
 */
const QueueRow = ({
    entry,
    locale,
    amount,
    outcome,
    problems,
    isSettling,
    isInFlight,
    isPlanned,
    onAmountChange,
}: {
    entry: PayoutQueueEntry;
    locale: Locale;
    amount: number;
    outcome?: SettlementOutcome;
    problems: readonly string[];
    isSettling: boolean;
    isInFlight: boolean;
    isPlanned: boolean;
    onAmountChange: (memberId: string, amount: number) => void;
}) => {
    const p = strings.parent.payouts;
    const d = strings.rewards.payday;
    const memberId = String(entry.memberId);
    const [showBreakdown, setShowBreakdown] = useState(false);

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
                    <Avatar name={entry.name} avatar={entry.avatar} seed={memberId} size='md' />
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

                <div className='flex items-center gap-3'>
                    {/* The row's own state during and after a batch. Icon as well as colour, so the
                        three outcomes are still distinguishable without it. */}
                    {isInFlight && (
                        <Chip tone='primary' icon='clock'>
                            {d.row.recording}
                        </Chip>
                    )}
                    {!isInFlight && outcome && (
                        <Chip tone={outcomeTone(outcome)} icon={outcomeIcon(outcome)}>
                            {d.row[outcome]}
                        </Chip>
                    )}
                    {!isInFlight && !outcome && isSettling && isPlanned && (
                        <Chip tone='neutral' icon='clock'>
                            {d.row.waiting}
                        </Chip>
                    )}

                    {/* Dashed gold, never solid: the app does not pretend the money has moved yet. */}
                    <CoinAmount amount={owed} tone='pending' size='xl' />
                </div>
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

            <Field label={p.amountLabel} description={d.amountHelp} className='min-w-[14rem]'>
                {({ id }) => (
                    <NumberInput
                        id={id}
                        value={amount}
                        onChange={value => onAmountChange(memberId, clampSettlement(value, owed))}
                        min={0}
                        max={owed}
                        suffix={` ${strings.common.kroner}`}
                        disabled={isSettling}
                        invalid={problems.length > 0}
                        className='max-w-[14rem]'
                    />
                )}
            </Field>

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
 * What was written down, once the batch has walked the whole list.
 *
 * Deliberately an account rather than a verdict. A payday is N facts on N streams, so "it worked" and
 * "it failed" are both untrue of the batch — three landing and one not is an ordinary Saturday. The
 * three groups are kept apart on screen for the same reason they are kept apart in `accountFor`: a
 * refusal is safe to send again and an unanswered call is not, and a screen that merged them would be
 * offering a one-tap way to hand over the same coins twice.
 */
const Outcome = ({
    account,
    onRetry,
}: {
    account: PaydayAccount;
    onRetry: (lines: readonly PaydayLine[]) => void;
}) => {
    const d = strings.rewards.payday;
    const attempted = account.recorded.length + account.refused.length + account.unrecorded.length;

    return (
        <Card padding='md' className='flex flex-col gap-4'>
            <h2 className='text-home-title-s font-bold text-home-text-primary'>{d.outcome.heading}</h2>

            <p className='text-home-body text-home-text-secondary'>
                {account.recorded.length === 0
                    ? d.outcome.noneRecorded
                    : account.everythingWasRecorded
                      ? format(d.outcome.allRecorded, {
                            count: account.recorded.length,
                            total: account.recordedTotal,
                        })
                      : format(d.outcome.someRecorded, {
                            count: account.recorded.length,
                            total: attempted,
                            amount: account.recordedTotal,
                        })}
            </p>

            {account.refused.length > 0 && (
                <div className='flex flex-col gap-2'>
                    <p className='text-home-body-s font-semibold text-home-text-primary'>
                        {d.outcome.refusedHeading}
                    </p>
                    <PlainList className='flex flex-col gap-1'>
                        {account.refused.map(settlement => (
                            <li key={settlement.memberId} className='flex flex-wrap gap-2'>
                                <span className='text-home-body-s font-semibold text-home-text-primary'>
                                    {settlement.name}
                                </span>
                                <span className={errorText}>{settlement.problems.join(' ')}</span>
                            </li>
                        ))}
                    </PlainList>
                    <Button
                        variant='secondary'
                        size='md'
                        iconLeft='clock'
                        className='w-fit'
                        onClick={() => onRetry(account.refused)}
                    >
                        {d.outcome.retry}
                    </Button>
                </div>
            )}

            {account.unrecorded.length > 0 && (
                <div role='alert' className='flex flex-col gap-2'>
                    <p className='text-home-body-s font-semibold text-home-text-primary'>
                        {d.outcome.unrecordedHeading}
                    </p>
                    <PlainList className='flex flex-col gap-1'>
                        {account.unrecorded.map(settlement => (
                            <li key={settlement.memberId} className='flex flex-wrap gap-2'>
                                <span className='text-home-body-s font-semibold text-home-text-primary'>
                                    {settlement.name}
                                </span>
                                <span className={errorText}>{settlement.problems.join(' ')}</span>
                            </li>
                        ))}
                    </PlainList>
                    {/* No retry button here, on purpose. See `retryable`. */}
                    <p className={helperText}>{d.outcome.unrecordedNote}</p>
                </div>
            )}
        </Card>
    );
};

/**
 * Payday.
 *
 * The screen the whole money mechanic exists for. Varde never moves money: a completed paid job
 * becomes a debt, and this list is the only thing standing between a child earning something and
 * actually receiving it. If it is not in front of a parent, the promise quietly breaks.
 *
 * ⚠ **Nothing on this screen may say the app paid, sent or transferred anything.** It records what a
 * parent asserts happened in the kitchen, afterwards. The button records; it does not pay.
 *
 * ⚠ **Every child's balance is visible at once, which makes this the closest thing to a leaderboard
 * the app contains.** The order is the server's — role, then name — and neither this view nor
 * `paydayOrder` may reorder it, add a sort control, or derive a rank or a "most". The tone is factual
 * throughout: a list of what is owed, never a reminder, never a nudge, never a count of how late
 * anybody is.
 */
export const PayoutQueueView = ({
    entries,
    locale,
    isLoading,
    amounts,
    plan,
    account,
    settlements,
    isSettling,
    settlingMemberId,
    onAmountChange,
    onSettle,
}: PayoutQueueViewProps) => {
    const p = strings.parent.payouts;
    const d = strings.rewards.payday;
    const total = totalOutstanding(entries);
    const outcomes = new Map(settlements.map(settlement => [settlement.memberId, settlement]));
    const planned = new Set(plan.map(line => line.memberId));
    const done = settlements.length;

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader title={p.title} subtitle={d.subtitle} />

            {entries.length > 0 && (
                <Toolbar ariaLabel={p.totalOwed}>
                    <span className='text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary'>
                        {p.totalOwed}
                    </span>
                    <CoinAmount amount={total} tone='pending' size='lg' />
                </Toolbar>
            )}

            {entries.length > 1 && <p className={helperText}>{d.notARanking}</p>}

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

            {paydayOrder(entries).map(entry => {
                const memberId = String(entry.memberId);
                const settlement = outcomes.get(memberId);
                return (
                    <QueueRow
                        key={memberId}
                        entry={entry}
                        locale={locale}
                        // Clamped on the way out as well as on the way in, so the number in the
                        // field is always the number the confirm will send. A partial settlement
                        // leaves the row in place with a smaller balance, and a typed amount from
                        // before the refresh would otherwise sit there offering to overpay while
                        // `paydayPlan` quietly clamped it to something else.
                        amount={clampSettlement(
                            amounts[memberId] ?? defaultSettlement(entry),
                            outstandingFor(entry)
                        )}
                        outcome={settlement?.outcome}
                        problems={settlement?.problems ?? []}
                        isSettling={isSettling}
                        isInFlight={settlingMemberId === memberId}
                        isPlanned={planned.has(memberId)}
                        onAmountChange={onAmountChange}
                    />
                );
            })}

            {entries.length > 0 && (
                <div className='flex flex-wrap items-center justify-end gap-4'>
                    {isSettling && (
                        <span aria-live='polite' className='text-home-body-s text-home-text-secondary'>
                            {format(d.progress, { done, total: plan.length })}
                        </span>
                    )}
                    <Button
                        variant='primary'
                        size='lg'
                        iconLeft='hand-coins'
                        loading={isSettling}
                        disabled={plan.length === 0}
                        onClick={() => onSettle(plan)}
                    >
                        {isSettling
                            ? d.recording
                            : plan.length === 0
                              ? d.confirmNone
                              : plan.length === 1
                                ? d.confirmOne
                                : format(d.confirmMany, { count: plan.length })}
                    </Button>
                </div>
            )}

            {!isSettling && !account.isEmpty && (
                <Outcome
                    account={account}
                    onRetry={lines =>
                        onSettle(
                            lines.map(line => ({
                                memberId: line.memberId,
                                name: line.name,
                                amount: line.amount,
                            }))
                        )
                    }
                />
            )}
        </div>
    );
};

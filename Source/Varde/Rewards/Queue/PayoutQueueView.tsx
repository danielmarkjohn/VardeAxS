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
    SegmentedControl,
    Toolbar,
} from 'Components';
import strings, { format, type Locale } from 'Strings';

import type { PayoutQueueEntry } from './Queue';
import {
    breakdownExplainsBalance,
    clampSettlement,
    defaultSettlement,
    defaultSettlementChoice,
    formatDay,
    outstandingFor,
    paydayOrder,
    totalOutstanding,
    type PaydayAccount,
    type PaydayLine,
    type PaydaySettlement,
    type SettlementChoice,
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
    /** Whether the visible plan is reconciled to a fresh successful queue answer. */
    canSettle: boolean;
    /** What the parent has typed per member id. An absent entry means the whole balance. */
    amounts: Readonly<Record<string, number>>;
    /** How the parent says they settled, per member id. An absent entry means coins. */
    choices: Readonly<Record<string, SettlementChoice>>;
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
    /** The promise whose fulfillment command is in flight, if any. */
    grantingClaimId?: string;
    /** Server messages from a refused fulfillment, keyed by claim id. */
    grantProblems: Readonly<Record<string, readonly string[]>>;
    /** A parent changed what they are settling with one member. */
    onAmountChange: (memberId: string, amount: number) => void;
    /** A parent changed how they say they settled with one member. */
    onChoiceChange: (memberId: string, choice: SettlementChoice) => void;
    /** Records what a parent says they handed over, one member at a time, in the given order. */
    onSettle: (lines: readonly PaydayLine[]) => void;
    /** Records that one claimed experience or savings goal was fulfilled. */
    onGrant: (memberId: string, claimId: string) => void;
    /** Opens this member's retained money history. */
    onLedger: (entry: PayoutQueueEntry) => void;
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
 *
 * The row carries two inputs, and the second one costs nothing when it is not needed: every row
 * starts on coins, so an ordinary Saturday is still amount-and-confirm. The alternative is there for
 * the Saturdays the queue used to rot on, when nobody in the house has cash.
 */
const QueueRow = ({
    entry,
    locale,
    amount,
    choice,
    outcome,
    problems,
    isSettling,
    canSettle,
    isInFlight,
    isPlanned,
    grantingClaimId,
    grantProblems,
    onAmountChange,
    onChoiceChange,
    onGrant,
    onLedger,
}: {
    entry: PayoutQueueEntry;
    locale: Locale;
    amount: number;
    choice: SettlementChoice;
    outcome?: SettlementOutcome;
    problems: readonly string[];
    isSettling: boolean;
    canSettle: boolean;
    isInFlight: boolean;
    isPlanned: boolean;
    grantingClaimId?: string;
    grantProblems: Readonly<Record<string, readonly string[]>>;
    onAmountChange: (memberId: string, amount: number) => void;
    onChoiceChange: (memberId: string, choice: SettlementChoice) => void;
    onGrant: (memberId: string, claimId: string) => void;
    onLedger: (entry: PayoutQueueEntry) => void;
}) => {
    const p = strings.parent.payouts;
    const d = strings.rewards.payday;
    const memberId = String(entry.memberId);
    const [showBreakdown, setShowBreakdown] = useState(false);

    // The completion log is a second read model and can lag behind the balance, so the itemisation
    // may simply not be there for a member who is genuinely owed money.
    const unsettled = entry.unsettled ?? [];
    const promises = entry.promises ?? [];
    const since = unsettled.length > 0 ? formatDay(entry.oldestUnsettledOn, locale) : '';
    const explains = breakdownExplainsBalance(entry);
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
                        <Button
                            variant='ghost'
                            size='sm'
                            iconLeft='coin'
                            aria-label={format(strings.rewards.ledger.openFor, {
                                name: entry.name,
                            })}
                            onClick={() => onLedger(entry)}
                        >
                            {strings.rewards.ledger.open}
                        </Button>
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
                    {owed > 0 && <CoinAmount amount={owed} tone='pending' size='xl' />}
                </div>
            </div>

            {unsettled.length > 0 && (
                <div className='flex flex-col gap-2'>
                    <button
                        type='button'
                        aria-expanded={showBreakdown}
                        onClick={() => setShowBreakdown((current) => !current)}
                        className={cn(
                            'inline-flex min-h-tap w-fit items-center gap-2 rounded-home-md px-2',
                            'text-home-body-s font-semibold text-home-primary-700',
                            'home-focus-ring cursor-pointer hover:bg-home-primary-50',
                        )}
                    >
                        <Icon
                            name='chevron-down'
                            size={18}
                            className={cn(
                                'transition-transform duration-[var(--home-duration-fast)]',
                                showBreakdown && 'rotate-180',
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
                                                {formatDay(
                                                    completion.completedOn,
                                                    locale,
                                                )}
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

                            {!explains && (
                                <p className={cn(helperText, 'mt-3')}>
                                    {p.breakdownMissing}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {owed > 0 && unsettled.length === 0 && (
                <p className={helperText}>{p.breakdownMissing}</p>
            )}

            {promises.length > 0 && (
                <div className='flex flex-col gap-3 rounded-home-lg bg-home-subtle px-4 py-3'>
                    <h3 className='text-home-title-s font-bold text-home-text-primary'>
                        {d.promises.heading}
                    </h3>
                    <PlainList className='flex flex-col gap-3'>
                        {promises.map((promise) => {
                            const claimId = promise.claimId.toString();
                            const promiseProblems = grantProblems[claimId] ?? [];

                            return (
                                <li key={claimId} className='flex flex-col gap-2'>
                                    <div className='flex flex-wrap items-center justify-between gap-3'>
                                        <div className='flex min-w-0 flex-col gap-1'>
                                            <span className='text-home-body font-semibold text-home-text-primary'>
                                                {promise.title}
                                            </span>
                                            <span className='text-home-caption text-home-text-tertiary'>
                                                {format(d.promises.claimedOn, {
                                                    date: formatDay(
                                                        promise.claimedOn,
                                                        locale,
                                                    ),
                                                })}
                                            </span>
                                        </div>
                                        <Button
                                            variant='primary'
                                            size='sm'
                                            loading={grantingClaimId === claimId}
                                            disabled={
                                                !canSettle ||
                                                isSettling ||
                                                (grantingClaimId !== undefined &&
                                                    grantingClaimId !== claimId)
                                            }
                                            aria-label={format(d.promises.fulfillFor, {
                                                title: promise.title,
                                                name: entry.name,
                                            })}
                                            onClick={() => onGrant(memberId, claimId)}
                                        >
                                            {d.promises.fulfill}
                                        </Button>
                                    </div>

                                    {promiseProblems.length > 0 && (
                                        <div role='alert' className='flex flex-col gap-1'>
                                            {promiseProblems.map((problem) => (
                                                <p key={problem} className={errorText}>
                                                    {problem}
                                                </p>
                                            ))}
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </PlainList>
                </div>
            )}

            {owed > 0 && (
                <div className='flex flex-wrap items-start gap-x-8 gap-y-4'>
                    <Field
                        label={p.amountLabel}
                        description={d.amountHelp}
                        className='min-w-[14rem]'
                    >
                        {({ id }) => (
                            <NumberInput
                                id={id}
                                value={amount}
                                onChange={(value) =>
                                    onAmountChange(memberId, clampSettlement(value, owed))
                                }
                                min={0}
                                max={owed}
                                suffix={` ${strings.common.kroner}`}
                                disabled={!canSettle || isSettling}
                                invalid={problems.length > 0}
                                className='max-w-[14rem]'
                            />
                        )}
                    </Field>

                    {/* Both options visible, never a dropdown: the alternative has to be discoverable
                    without a tap, or the parent who needs it goes on not clearing the queue. It
                    records how the money moved and selects nothing the app performs. */}
                    <div className='flex flex-col gap-2'>
                        <SegmentedControl
                            label={d.settledAs.label}
                            value={choice}
                            options={[
                                { value: 'cash', label: d.settledAs.cash },
                                { value: 'savings', label: d.settledAs.savings },
                            ]}
                            onChange={(next) => onChoiceChange(memberId, next)}
                        />
                        <p className={helperText}>{d.settledAs.help}</p>
                    </div>
                </div>
            )}

            {problems.length > 0 && (
                <div role='alert' className='flex flex-col gap-1'>
                    {problems.map((problem) => (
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
    canRetry,
    onRetry,
}: {
    account: PaydayAccount;
    canRetry: boolean;
    onRetry: (lines: readonly PaydayLine[]) => void;
}) => {
    const d = strings.rewards.payday;
    const attempted =
        account.recorded.length + account.refused.length + account.unrecorded.length;

    return (
        <Card padding='md' className='flex flex-col gap-4'>
            <h2 className='text-home-title-s font-bold text-home-text-primary'>
                {d.outcome.heading}
            </h2>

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

            {/* Only when both were used. An all-coins payday reads exactly as it did before this
                choice existed, and the split is about this batch alone — the app keeps no running
                total of what has been put away, because it never learns when any comes back out. */}
            {account.recordedInMoreThanOneWay && (
                <p className='text-home-body-s text-home-text-secondary'>
                    {format(d.outcome.splitByKind, {
                        cash: account.recordedByKind.cash,
                        savings: account.recordedByKind.savings,
                    })}
                </p>
            )}

            {account.refused.length > 0 && (
                <div className='flex flex-col gap-2'>
                    <p className='text-home-body-s font-semibold text-home-text-primary'>
                        {d.outcome.refusedHeading}
                    </p>
                    <PlainList className='flex flex-col gap-1'>
                        {account.refused.map((settlement) => (
                            <li
                                key={settlement.memberId}
                                className='flex flex-wrap gap-2'
                            >
                                <span className='text-home-body-s font-semibold text-home-text-primary'>
                                    {settlement.name}
                                </span>
                                <span className={errorText}>
                                    {settlement.problems.join(' ')}
                                </span>
                            </li>
                        ))}
                    </PlainList>
                    <Button
                        variant='secondary'
                        size='md'
                        iconLeft='clock'
                        className='w-fit'
                        disabled={!canRetry}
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
                        {account.unrecorded.map((settlement) => (
                            <li
                                key={settlement.memberId}
                                className='flex flex-wrap gap-2'
                            >
                                <span className='text-home-body-s font-semibold text-home-text-primary'>
                                    {settlement.name}
                                </span>
                                <span className={errorText}>
                                    {settlement.problems.join(' ')}
                                </span>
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
    canSettle,
    amounts,
    choices,
    plan,
    account,
    settlements,
    isSettling,
    settlingMemberId,
    grantingClaimId,
    grantProblems,
    onAmountChange,
    onChoiceChange,
    onSettle,
    onGrant,
    onLedger,
}: PayoutQueueViewProps) => {
    const p = strings.parent.payouts;
    const d = strings.rewards.payday;
    const total = totalOutstanding(entries);
    const outcomes = new Map(
        settlements.map((settlement) => [settlement.memberId, settlement]),
    );
    const planned = new Set(plan.map((line) => line.memberId));
    const done = settlements.length;

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader title={p.title} subtitle={d.subtitle} />

            {total > 0 && (
                <Toolbar ariaLabel={p.totalOwed}>
                    <span className='text-home-caption font-bold tracking-[0.07em] text-home-text-tertiary uppercase'>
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

            {paydayOrder(entries).map((entry) => {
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
                            outstandingFor(entry),
                        )}
                        choice={choices[memberId] ?? defaultSettlementChoice}
                        outcome={settlement?.outcome}
                        problems={settlement?.problems ?? []}
                        isSettling={isSettling}
                        canSettle={canSettle}
                        isInFlight={settlingMemberId === memberId}
                        isPlanned={planned.has(memberId)}
                        grantingClaimId={grantingClaimId}
                        grantProblems={grantProblems}
                        onAmountChange={onAmountChange}
                        onChoiceChange={onChoiceChange}
                        onGrant={onGrant}
                        onLedger={onLedger}
                    />
                );
            })}

            {total > 0 && (
                <div className='flex flex-wrap items-center justify-end gap-4'>
                    {isSettling && (
                        <span
                            aria-live='polite'
                            className='text-home-body-s text-home-text-secondary'
                        >
                            {format(d.progress, { done, total: plan.length })}
                        </span>
                    )}
                    <Button
                        variant='primary'
                        size='lg'
                        iconLeft='hand-coins'
                        loading={isSettling}
                        disabled={
                            !canSettle ||
                            plan.length === 0 ||
                            grantingClaimId !== undefined
                        }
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
                    canRetry={canSettle}
                    onRetry={(lines) =>
                        onSettle(
                            // The kind travels with the retry. Re-sending a settlement the parent
                            // recorded as put away, as coins, would file a different assertion than
                            // the one they made — and they would never see that it happened.
                            lines.map((line) => ({
                                memberId: line.memberId,
                                name: line.name,
                                amount: line.amount,
                                kind: line.kind,
                            })),
                        )
                    }
                />
            )}
        </div>
    );
};

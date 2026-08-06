import {
    Button,
    Card,
    CoinAmount,
    EmptyState,
    PageHeader,
    Toolbar,
    cn,
    errorText,
    helperText,
} from 'Components';
import strings, { format } from 'Strings';

import type { RewardOffering } from './Catalog';
import { countRewards, isPriced, isUnassigned, orderedRewards, rewardKindKey } from './rewardsPageState';

/** Props for {@link RewardsView}. */
export interface RewardsViewProps {
    /** Every reward the household has ever offered. */
    rewards: readonly RewardOffering[];
    /** Member names by id, for the "who" column. */
    membersById: ReadonlyMap<string, string>;
    /** The query has not answered yet. */
    isLoading: boolean;
    /** Whether withdrawn rewards are in the table. */
    showWithdrawn: boolean;
    /** Flips withdrawn rewards in and out. */
    onToggleWithdrawn: () => void;
    /** Opens the offering form. */
    onOffer: () => void;
    /** Takes a reward off the catalogue. */
    onWithdraw: (rewardId: string) => void;
    /** The reward whose withdrawal is in flight, if any. */
    withdrawingRewardId?: string;
    /** Server messages from a withdrawal that came back refused. */
    problems: readonly string[];
}

const headerCell = 'px-4 py-3 text-left text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary whitespace-nowrap';
const bodyCell = 'px-4 py-3 align-middle text-home-body-s text-home-text-primary';

/**
 * The reward catalogue.
 *
 * Three kinds priced in one currency — coins, an outing, a thing being saved for — which is the
 * point: choosing between them is a real trade, and the child makes it. Penger alone is unpriced,
 * and the table says so in words rather than printing a misleading `0 kr`.
 *
 * Withdrawn rewards stay listed, dimmed, because somebody's history points at one and a claim that
 * refers to a row nobody can see is a hole in the record.
 */
export const RewardsView = ({
    rewards,
    membersById,
    isLoading,
    showWithdrawn,
    onToggleWithdrawn,
    onOffer,
    onWithdraw,
    withdrawingRewardId,
    problems,
}: RewardsViewProps) => {
    const r = strings.parent.rewards;
    const counts = countRewards(rewards);
    const rows = orderedRewards(rewards, showWithdrawn);

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader
                title={r.title}
                subtitle={r.subtitle}
                actions={
                    <Button variant='primary' iconLeft='plus' onClick={onOffer}>
                        {r.offer}
                    </Button>
                }
            />

            <Toolbar
                ariaLabel={r.title}
                actions={
                    counts.withdrawn > 0 && (
                        <Button variant='ghost' size='sm' onClick={onToggleWithdrawn}>
                            {showWithdrawn ? r.hideWithdrawn : r.showWithdrawn}
                        </Button>
                    )
                }
            >
                <span className='text-home-body-s text-home-text-secondary'>
                    {format(r.availableCount, { count: counts.available })}
                </span>
                {counts.withdrawn > 0 && (
                    <span className='text-home-body-s text-home-text-tertiary'>
                        {format(r.withdrawnCount, { count: counts.withdrawn })}
                    </span>
                )}
            </Toolbar>

            {problems.length > 0 && (
                <div role='alert' className='flex flex-col gap-1'>
                    {problems.map(problem => (
                        <p key={problem} className={errorText}>
                            {problem}
                        </p>
                    ))}
                </div>
            )}

            {isLoading && rows.length === 0 && (
                <EmptyState icon='clock' title={strings.parent.shared.loading} />
            )}

            {!isLoading && rewards.length === 0 && (
                <EmptyState
                    icon='trophy'
                    title={r.empty.title}
                    description={r.empty.description}
                    action={
                        <Button variant='primary' iconLeft='plus' onClick={onOffer}>
                            {r.offer}
                        </Button>
                    }
                />
            )}

            {rows.length > 0 && (
                <Card padding='none' className='overflow-hidden'>
                    <div className='overflow-x-auto'>
                        <table className='w-full border-collapse'>
                            <caption className='sr-only'>{r.subtitle}</caption>
                            <thead className='bg-home-subtle'>
                                <tr className='border-b border-home-border-default'>
                                    <th scope='col' className={headerCell}>{r.columns.reward}</th>
                                    <th scope='col' className={headerCell}>{r.columns.kind}</th>
                                    <th scope='col' className={headerCell}>{r.columns.price}</th>
                                    <th scope='col' className={headerCell}>{r.columns.unlocksAt}</th>
                                    <th scope='col' className={headerCell}>{r.columns.who}</th>
                                    <th scope='col' className={cn(headerCell, 'text-right')}>
                                        <span className='sr-only'>{r.columns.actions}</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-home-border-subtle'>
                                {rows.map(reward => {
                                    const rewardId = reward.id.toString();
                                    const availableTo = reward.availableTo?.toString();
                                    const who = isUnassigned(availableTo)
                                        ? strings.parent.shared.anyone
                                        : (membersById.get(availableTo ?? '') ??
                                          strings.parent.shared.unknownMember);

                                    return (
                                        <tr
                                            key={rewardId}
                                            className={cn(reward.isWithdrawn && 'opacity-55')}
                                        >
                                            <th
                                                scope='row'
                                                className={cn(bodyCell, 'text-left font-semibold')}
                                            >
                                                <span
                                                    className={cn(
                                                        reward.isWithdrawn && 'line-through decoration-2'
                                                    )}
                                                >
                                                    {reward.title}
                                                </span>
                                                {reward.isWithdrawn && (
                                                    <span className='ml-2 rounded-home-pill bg-home-locked-soft px-2 py-0.5 text-home-caption font-bold text-home-locked-ink'>
                                                        {r.withdrawn}
                                                    </span>
                                                )}
                                            </th>
                                            <td className={bodyCell}>
                                                <span className='inline-flex items-center rounded-home-pill bg-home-primary-50 px-3 py-1 text-home-caption font-bold text-home-primary-700'>
                                                    {strings.rewards.kind[rewardKindKey(reward.kind)].name}
                                                </span>
                                            </td>
                                            <td className={bodyCell}>
                                                {isPriced(reward.kind) ? (
                                                    <CoinAmount
                                                        amount={reward.price}
                                                        tone='plain'
                                                        size='sm'
                                                        showIcon={false}
                                                    />
                                                ) : (
                                                    /* Never `0 kr` — that reads as free, not as unpriced. */
                                                    <span className='text-home-text-tertiary'>
                                                        {r.unpriced}
                                                    </span>
                                                )}
                                            </td>
                                            <td className={cn(bodyCell, 'home-tnum whitespace-nowrap')}>
                                                <span title={format(strings.parent.shared.unlocksAt, { level: reward.unlocksAt })}>
                                                    {format(strings.parent.shared.levelShort, {
                                                        level: reward.unlocksAt,
                                                    })}
                                                </span>
                                            </td>
                                            <td className={bodyCell}>{who}</td>
                                            <td className={cn(bodyCell, 'text-right')}>
                                                {!reward.isWithdrawn && (
                                                    <Button
                                                        variant='ghost'
                                                        size='sm'
                                                        iconLeft='trash'
                                                        loading={withdrawingRewardId === rewardId}
                                                        aria-label={format(r.withdrawLabel, {
                                                            title: reward.title,
                                                        })}
                                                        onClick={() => onWithdraw(rewardId)}
                                                    >
                                                        {r.withdraw}
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {counts.withdrawn > 0 && showWithdrawn && <p className={helperText}>{r.withdrawnNote}</p>}
        </div>
    );
};

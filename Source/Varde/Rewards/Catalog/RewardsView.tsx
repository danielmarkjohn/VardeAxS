import type { ReactNode } from 'react';

import {
    Button,
    Card,
    CoinAmount,
    EmptyState,
    PageHeader,
    PlainList,
    Toolbar,
    cn,
    errorText,
    fieldLabel,
    helperText,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import type { RewardOffering } from './Catalog';
import { countRewards, isPriced, isUnassigned, orderedRewards, rewardKindKey } from './rewardsPageState';

/** Props for {@link RewardsView}. */
export interface RewardsViewProps {
    /** Every reward the household has ever offered. */
    rewards: readonly RewardOffering[];
    /** Member names by id, for the "who" column. */
    membersById: ReadonlyMap<string, string>;
    /** Which surface this is being drawn on. Only `desktop` gets the table; see {@link RewardCards}. */
    surface: SurfaceMode;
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

/** Who a reward is for, in the words the table and the cards both use. */
const whoFor = (availableTo: string, membersById: ReadonlyMap<string, string>): string =>
    isUnassigned(availableTo)
        ? strings.parent.shared.anyone
        : (membersById.get(availableTo) ?? strings.parent.shared.unknownMember);

/** Props for {@link Detail}. */
interface DetailProps {
    /** The column name this value would have sat under in the table. */
    label: string;
    /** The value itself. */
    children: ReactNode;
}

/** One label-and-value pair inside a reward card — the column name, and what stood under it. */
const Detail = ({ label, children }: DetailProps) => (
    <div className='flex flex-col gap-1'>
        <dt className={fieldLabel}>{label}</dt>
        <dd className='m-0 text-home-body text-home-text-primary'>{children}</dd>
    </div>
);

/** Props for {@link RewardCards}. */
interface RewardCardsProps {
    /** The rewards to draw, already ordered and filtered. */
    rows: readonly RewardOffering[];
    /** Member names by id. */
    membersById: ReadonlyMap<string, string>;
    /** Takes a reward off the catalogue. */
    onWithdraw: (rewardId: string) => void;
    /** The reward whose withdrawal is in flight, if any. */
    withdrawingRewardId?: string;
}

/**
 * The catalogue as one card per reward — the shape for every surface that is not a desktop.
 *
 * ⚠ **This said "the wall tablet's shape", and it deferred its whole argument to `ChoreCards` in the
 * chore catalogue. That argument was wrong in the same way both files were wrong, and the deferral
 * is what carried it here.** The condition selecting these cards read `surface === 'kiosk'`, which
 * asks *is this the wall tablet* when the thing the cards exist for is **narrowness** — and
 * `getStoredSurfaceMode()` defaults to `'phone'`, so an unconfigured device, which is what a phone
 * out of the box is, got the desktop table. Measured at 390 px, in Norwegian, signed in as a parent:
 * the first row's **Trekk tilbake** sat at **x 572, right edge 734**, inside a scroller **356 px**
 * wide holding a **733 px** table. The page itself did not overflow (`body.scrollWidth` 390), so the
 * failure was contained and unusable rather than visibly broken.
 *
 * So the reasoning is written out here rather than borrowed, because a cross-reference to an
 * explanation is a dependency on that explanation, and this file inherited the defect the moment the
 * explanation it pointed at turned out to name a surface instead of a property. The argument, in
 * full:
 *
 * ── Why the table is not simply narrower here ────────────────────────────────────────────────────
 *
 * Six columns — reward, kind, price, level, who, and the withdraw control — do not fit a phone at
 * any type size, and they do not fit the wall tablet either: the kiosk draws into the same 38 rem
 * content column, which is 760 px at the 20 px kiosk root, and the table wants more than that at
 * kiosk type sizes. The two surfaces fail for different reasons and the failure is the same failure,
 * which is the tell that the property is width and not identity.
 *
 * Two alternatives were considered and both lose. **Dropping columns** hides what a parent came to
 * read — the price and the level are the whole reason to open this screen. **A sideways scroll**
 * puts the withdraw control off the right edge of a box a person has to discover is scrollable; on a
 * wall nobody performs that gesture at all, and on a phone the column that scrolls away first is the
 * title, so what is left is five identical `Trekk tilbake` buttons with nothing naming what they
 * withdraw.
 *
 * A future column diet would retire the *kiosk's* use of these cards and not the phone's: 733 px has
 * never had anywhere to go in 356 px, and no diet closes that gap. The test is therefore "is this a
 * desktop" — the table is the desktop's shape and nothing else's.
 */
const RewardCards = ({
    rows,
    membersById,
    onWithdraw,
    withdrawingRewardId,
}: RewardCardsProps) => {
    const r = strings.parent.rewards;

    return (
        <PlainList className='flex flex-col gap-4' ariaLabel={r.subtitle}>
            {rows.map(reward => {
                const rewardId = String(reward.id);
                const who = whoFor(String(reward.availableTo ?? ''), membersById);

                return (
                    <li key={rewardId}>
                        <Card
                            padding='md'
                            className={cn(
                                'flex flex-col gap-4',
                                reward.isWithdrawn && 'opacity-55'
                            )}
                        >
                            <div className='flex flex-wrap items-center gap-3'>
                                {/* An `h2`, not an `h3`. The `PageHeader`'s `h1` is the page's
                                    only other heading, so an `h3` here skipped a level. */}
                                <h2
                                    className={cn(
                                        'text-home-title-s font-semibold text-home-text-primary',
                                        reward.isWithdrawn && 'line-through decoration-2'
                                    )}
                                >
                                    {reward.title}
                                </h2>
                                <span className='inline-flex items-center rounded-home-pill bg-home-primary-50 px-3 py-1 text-home-caption font-bold text-home-primary-700'>
                                    {strings.rewards.kind[rewardKindKey(reward.kind)].name}
                                </span>
                                {reward.isWithdrawn && (
                                    <span className='rounded-home-pill bg-home-locked-soft px-3 py-1 text-home-caption font-bold text-home-locked-ink'>
                                        {r.withdrawn}
                                    </span>
                                )}
                            </div>

                            <dl className='m-0 grid grid-cols-2 gap-x-4 gap-y-3'>
                                <Detail label={r.columns.price}>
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
                                </Detail>
                                <Detail label={r.columns.unlocksAt}>
                                    <span className='home-tnum'>
                                        {format(strings.parent.shared.levelShort, {
                                            level: reward.unlocksAt,
                                        })}
                                    </span>
                                </Detail>
                                <Detail label={r.columns.who}>{who}</Detail>
                            </dl>

                            {!reward.isWithdrawn && (
                                <Button
                                    variant='ghost'
                                    size='lg'
                                    iconLeft='trash'
                                    loading={withdrawingRewardId === rewardId}
                                    aria-label={format(r.withdrawLabel, { title: reward.title })}
                                    onClick={() => onWithdraw(rewardId)}
                                >
                                    {r.withdraw}
                                </Button>
                            )}
                        </Card>
                    </li>
                );
            })}
        </PlainList>
    );
};

/**
 * The reward catalogue.
 *
 * Three kinds priced in one currency — coins, an outing, a thing being saved for — which is the
 * point: choosing between them is a real trade, and the child makes it. Penger alone is unpriced,
 * and the table says so in words rather than printing a misleading `0 kr`.
 *
 * Withdrawn rewards stay listed, dimmed, because somebody's history points at one and a claim that
 * refers to a row nobody can see is a hole in the record.
 *
 * Only the desktop gets the table; every narrower surface gets cards — see {@link RewardCards}.
 */
export const RewardsView = ({
    rewards,
    membersById,
    surface,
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
    // The table is the desktop's shape and nothing else's — see `RewardCards` for the measurements
    // behind that, on both of the surfaces this now covers.
    const table = surface === 'desktop';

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
                {/* ⚠ No count at all until the catalogue has answered — see the same guard on
                    `ChoresView`. «0 i katalogen» over a catalogue holding six rewards is the
                    `?? 0` defect in a different type. */}
                {!isLoading && (
                    <span className='text-home-body-s text-home-text-secondary'>
                        {format(r.availableCount, { count: counts.available })}
                    </span>
                )}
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

            {rows.length > 0 && !table && (
                <RewardCards
                    rows={rows}
                    membersById={membersById}
                    onWithdraw={onWithdraw}
                    withdrawingRewardId={withdrawingRewardId}
                />
            )}

            {rows.length > 0 && table && (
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
                                    const rewardId = String(reward.id);
                                    const who = whoFor(
                                        String(reward.availableTo ?? ''),
                                        membersById
                                    );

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

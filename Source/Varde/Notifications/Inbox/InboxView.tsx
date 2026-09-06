import { useState } from 'react';

import {
    Avatar,
    Button,
    Card,
    cn,
    CoinAmount,
    EmptyState,
    errorText,
    helperText,
    Icon,
    NoAnswerNotice,
    PageHeader,
    PlainList,
    Toolbar,
} from 'Components';
import strings, { format, type Locale } from 'Strings';

import { NotificationKind } from '../NotificationKind';
import {
    coversEveryLine,
    formatDay,
    groupKey,
    groupsOf,
    lineTitle,
    linesInGroup,
    roleChangedWordingOf,
    settlementWordingOf,
    showsTotal,
    totalWasSettled,
    waitingCount,
    type DigestGroupLike,
    type DigestLike,
} from './inboxState';

/** Props for {@link InboxView}. */
export interface InboxViewProps {
    /** The digest, newest group first. The server orders it; this view never re-sorts. */
    digest: DigestLike | undefined;
    /** The language being rendered, for date formatting. */
    locale: Locale;
    /** The query has not answered yet. */
    isLoading: boolean;
    /**
     * The digest stopped answering, so nothing is coming.
     *
     * ⚠ Distinct from `problems`, which carries what the SERVER said about a receipt. This is the
     * case where it said nothing at all — see `queryReachState.ts`. It is also the one thing standing
     * between an outage and the celebration below: an unanswered digest and a fully-read inbox are
     * the same empty digest, and only one of them deserves a tick.
     */
    hasNoAnswer: boolean;
    /** Asks the house for the digest again. */
    onTryAgain: () => void;
    /** The group whose receipts are in flight, if any, by {@link groupKey}. */
    clearingKey?: string;
    /** The whole inbox is being cleared. */
    isClearingAll: boolean;
    /** Server messages from a receipt that came back refused. */
    problems: readonly string[];
    /** Puts one group's notices behind the member. */
    onClearGroup: (group: DigestGroupLike) => void;
    /** Puts everything waiting behind the member. */
    onClearAll: () => void;
    /**
     * Opens the screen that decides what lands here.
     *
     * ⚠ Drawn in the header rather than in the toolbar beside *clear everything*, and that is not a
     * layout preference. The toolbar renders only when `groups.length > 0`, so a control placed
     * there would be missing on exactly the inbox where somebody is most likely to be asking why it
     * is quiet — and a door that is only sometimes there is the defect this whole change exists to
     * close, one screen further down.
     */
    onOpenSettings: () => void;
}

/**
 * The sentence a group is said in.
 *
 * Read inside a render rather than at module scope: `strings` resolves against whichever language is
 * active at the moment it is touched, so a module constant would freeze every sentence in whatever
 * language the bundle happened to boot in.
 *
 * The `switch` is exhaustive over `NotificationKind` on purpose. A kind added to the enum later
 * should be a compile error here — a new fact reaching the household as a blank row is the failure
 * this module is least able to notice.
 *
 * A settlement branches once more, on how it was settled, because coins in a hand and money put away
 * in the sparegris are two different facts about a child's own money and one sentence cannot be true
 * of both. The choice is {@link settlementWordingOf}'s, so it can be specified without a DOM.
 */
const sentenceFor = (group: DigestGroupLike, name: string, count: number): string => {
    const sentences = strings.notifications.group;

    const wording = (() => {
        switch (group.kind) {
            case NotificationKind.choreCompleted:
                return sentences.choreCompleted;
            case NotificationKind.rewardClaimed:
                return sentences.rewardClaimed;
            case NotificationKind.rewardSettled:
                return sentences.rewardSettled[settlementWordingOf(group)];
            case NotificationKind.memberJoined:
                return sentences.memberJoined;
            case NotificationKind.memberSteppedBack:
                return sentences.memberSteppedBack;
            case NotificationKind.memberRejoined:
                return sentences.memberRejoined;
            case NotificationKind.memberRoleChanged:
                return sentences.memberRoleChanged[roleChangedWordingOf(group)];
            case NotificationKind.taskAssigned:
                return sentences.taskAssigned;
            case NotificationKind.none:
            case undefined:
            default:
                return sentences.other;
        }
    })();

    return format(count > 1 ? wording.many : wording.one, { name, count });
};

/**
 * One group: who, what, how many, and one control that puts it behind you.
 *
 * The individual lines are collapsed by default and that is the point of the whole module — ten
 * completions on a Saturday morning are one row a parent reads in a second, and the four lines
 * underneath are there for whoever wants them rather than for everybody.
 *
 * Expansion is local component state rather than a prop, because it is a fact about this card on
 * this screen right now and nothing else needs to know. It survives a refresh because
 * {@link groupKey} does not move when the group gains a line.
 */
const DigestCard = ({
    group,
    locale,
    isClearing,
    onClear,
}: {
    group: DigestGroupLike;
    locale: Locale;
    isClearing: boolean;
    onClear: (group: DigestGroupLike) => void;
}) => {
    const copy = strings.notifications.inbox;
    const [expanded, setExpanded] = useState(false);

    const count = linesInGroup(group);
    const name = group.aboutName ?? '';
    const day = formatDay(group.on, locale);
    const lines = group.entries ?? [];

    return (
        <Card padding='md' className='flex flex-col gap-4'>
            <div className='flex flex-wrap items-center justify-between gap-4'>
                <div className='flex min-w-0 items-center gap-4'>
                    <Avatar
                        name={name}
                        avatar={group.aboutAvatar}
                        seed={String(group.about ?? '')}
                        size='md'
                    />
                    <div className='min-w-0'>
                        <p className='text-home-body-l font-bold text-home-text-primary'>
                            {sentenceFor(group, name, count)}
                        </p>
                        {day && (
                            <p className='text-home-body-s text-home-text-secondary'>
                                {day}
                            </p>
                        )}
                    </div>
                </div>

                {showsTotal(group) && (
                    <CoinAmount
                        amount={group.total ?? 0}
                        tone={totalWasSettled(group) ? 'coin' : 'pending'}
                        size='lg'
                    />
                )}
            </div>

            {lines.length > 0 && (
                <div className='flex flex-col gap-2'>
                    <button
                        type='button'
                        aria-expanded={expanded}
                        onClick={() => setExpanded((current) => !current)}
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
                                expanded && 'rotate-180',
                            )}
                        />
                        {expanded ? copy.collapse : copy.expand}
                    </button>

                    {expanded && (
                        <div className='rounded-home-lg bg-home-subtle px-4 py-3'>
                            <p className='sr-only'>{copy.linesHeading}</p>
                            <PlainList className='flex flex-col gap-2'>
                                {lines.map((line) => (
                                    <li
                                        key={line.id}
                                        className='flex flex-wrap items-baseline justify-between gap-3'
                                    >
                                        <span className='min-w-0 text-home-body-s text-home-text-primary'>
                                            {group.kind ===
                                            NotificationKind.memberRoleChanged
                                                ? undefined
                                                : lineTitle(line)}
                                        </span>
                                        <span className='flex items-baseline gap-4'>
                                            <span className='text-home-caption text-home-text-tertiary'>
                                                {formatDay(line.on, locale)}
                                            </span>
                                            {typeof line.amount === 'number' &&
                                                line.amount > 0 && (
                                                    <CoinAmount
                                                        amount={line.amount}
                                                        tone='plain'
                                                        size='sm'
                                                        showIcon={false}
                                                    />
                                                )}
                                        </span>
                                    </li>
                                ))}
                            </PlainList>
                        </div>
                    )}
                </div>
            )}

            {!coversEveryLine(group) && <p className={helperText}>{copy.partial}</p>}

            <div className='flex justify-end'>
                <Button
                    variant='secondary'
                    size='child'
                    iconLeft='check'
                    loading={isClearing}
                    onClick={() => onClear(group)}
                >
                    {isClearing ? copy.clearing : copy.markGroupRead}
                </Button>
            </div>
        </Card>
    );
};

/**
 * What one member has been told and not yet put behind them.
 *
 * The only surface any of this module is seen on — decision D15 rules that nothing is ever pushed,
 * so a notice that is not on this screen has reached nobody. That makes the screen's job the
 * opposite of urgent: it is a record of what happened, read when somebody chooses to read it.
 *
 * Nothing here escalates. There is no red, no count of days, no "still waiting", and no sentence
 * about anything that did not happen. An emptied inbox celebrates, for the same reason an emptied
 * chore board does — it is the best outcome the screen has, and rendering it grey would throw that
 * away.
 */
export const InboxView = ({
    digest,
    locale,
    isLoading,
    hasNoAnswer,
    onTryAgain,
    clearingKey,
    isClearingAll,
    problems,
    onClearGroup,
    onClearAll,
    onOpenSettings,
}: InboxViewProps) => {
    const copy = strings.notifications.inbox;
    const groups = groupsOf(digest);
    const waiting = waitingCount(digest);

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader
                title={copy.title}
                subtitle={copy.subtitle}
                actions={
                    <Button
                        variant='ghost'
                        size='child'
                        iconLeft='settings'
                        onClick={onOpenSettings}
                    >
                        {strings.notifications.settings.open}
                    </Button>
                }
            />

            {groups.length > 0 && (
                <Toolbar
                    ariaLabel={copy.title}
                    actions={
                        <Button
                            variant='ghost'
                            size='md'
                            iconLeft='inbox'
                            loading={isClearingAll}
                            onClick={onClearAll}
                        >
                            {isClearingAll ? copy.clearing : copy.clearAll}
                        </Button>
                    }
                >
                    <span className='text-home-caption font-bold tracking-[0.07em] text-home-text-tertiary uppercase'>
                        {waiting === 1
                            ? copy.waitingOne
                            : format(copy.waitingMany, { count: waiting })}
                    </span>
                </Toolbar>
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

            {/* Replaces the spinner rather than sitting over it: two lines saying "still coming"
                and "not coming" at once is worse than either. */}
            {hasNoAnswer && (
                <NoAnswerNotice
                    message={strings.common.noAnswer.child.line}
                    stale={groups.length > 0}
                    onTryAgain={onTryAgain}
                    size='child'
                />
            )}

            {isLoading && !hasNoAnswer && groups.length === 0 && (
                <EmptyState icon='clock' title={copy.looking} />
            )}

            {/* ⚠ `!hasNoAnswer` as well as `!isLoading`, and this is the branch that matters most on
                the screen: it does not merely say the inbox is empty, it CELEBRATES — a tick and a
                `tone='celebrate'`. Congratulating a member on having read everything, when in fact
                nothing could be read, is the confident false statement this whole mechanism exists
                to stop. */}
            {!isLoading && !hasNoAnswer && groups.length === 0 && (
                <EmptyState
                    icon='check-circle'
                    tone='celebrate'
                    title={copy.empty.title}
                    description={copy.empty.description}
                />
            )}

            {groups.map((group) => {
                const key = groupKey(group);
                return (
                    <DigestCard
                        key={key}
                        group={group}
                        locale={locale}
                        isClearing={clearingKey === key}
                        onClear={onClearGroup}
                    />
                );
            })}
        </div>
    );
};

import type { ReactNode } from 'react';

import {
    Button,
    Card,
    Chip,
    cn,
    EmptyState,
    Icon,
    NoAnswerNotice,
    PageHeader,
    PlainList,
    Toolbar,
} from 'Components';
import type { ChipTone, IconName } from 'Components';
import type { Locale } from 'Strings';
import strings, { format } from 'Strings';

import {
    bandsWithTasks,
    formatDay,
    hasDueDate,
    isBoardClear,
    ownershipActionFor,
    type OwnershipAction,
    type TaskBand,
    type TaskBoardGroups,
    type TaskCard,
} from './taskBoardState';

/** Which board is being shown. */
export type TaskScope = 'mine' | 'household';

/** Props for {@link TaskBoardView}. */
export interface TaskBoardViewProps {
    /** The board, already banded. */
    readonly groups: TaskBoardGroups;
    /** Which board is being shown. */
    readonly scope: TaskScope;
    /** The language being rendered, for the date format. */
    readonly locale: Locale;
    /** The first query has not answered yet. */
    readonly loading: boolean;
    /**
     * The board stopped answering, so no tasks are coming.
     *
     * ⚠ Distinct from `problems`, which carries what the SERVER said about a command. This is the
     * case where it said nothing at all — see `queryReachState.ts`. It also guards the empty state
     * below: `ForMember` and `ForHousehold` both default to `[]`, so an outage and a household with
     * nothing left to do are the same array, and only one of them should be congratulated.
     */
    readonly hasNoAnswer: boolean;
    /** Asks the house for the board again. */
    readonly onTryAgain: () => void;
    /** Whether the person looking may drop and hand on. */
    readonly canManage: boolean;
    /** What each task's owner is called, keyed on the task id. */
    readonly ownerNames: Readonly<Record<string, string>>;
    /** What went wrong, already localized by the server. */
    readonly problems: readonly string[];
    /** The task that just left the board, so it can be put back. */
    readonly undo?: { readonly id: string; readonly title: string };
    /** Switches board. */
    readonly onScopeChange: (scope: TaskScope) => void;
    /** Opens the sheet that writes a task down. */
    readonly onNewTask: () => void;
    /** Marks one task done. */
    readonly onComplete: (card: TaskCard) => void;
    /** Takes an unassigned task or leaves the caller's task for somebody else. */
    readonly onOwnershipAction: (card: TaskCard, action: OwnershipAction) => void;
    /**
     * Opens the sheet that gives one task a different day, or no day at all.
     *
     * ⚠ Offered to everybody, not gated on {@link TaskBoardViewProps.canManage}. `Drop` is the
     * parent's way off the board, so without this a child who wrote something down and did not get
     * to it had no exit at all — the row went red and stayed red.
     */
    readonly onMove: (card: TaskCard) => void;
    /** Sets one task aside. */
    readonly onDrop: (card: TaskCard) => void;
    /** Opens the sheet that hands one task on. */
    readonly onReassign: (card: TaskCard) => void;
    /** Puts the task in {@link undo} back on the board. */
    readonly onReopen: () => void;
    /** Dismisses the undo strip without putting anything back. */
    readonly onDismissUndo: () => void;
    /** The sheets, rendered by the page so this stays props-only. */
    readonly sheets?: ReactNode;
}

/**
 * The mark on each band heading.
 *
 * A shape as well as a tone, so overdue is legible without colour. Nothing here is a count and there
 * is nowhere to put one — a board that says a number in red at somebody who is already aware of the
 * number has stopped being a board.
 */
const bandIcons: Record<TaskBand, IconName> = {
    overdue: 'clock',
    dueToday: 'sun',
    mine: 'users',
    unassigned: 'circle',
    elsewhere: 'users',
};

const bandHeadingTones: Record<TaskBand, string> = {
    overdue: 'text-home-overdue-ink',
    dueToday: 'text-home-due-ink',
    mine: 'text-home-text-primary',
    unassigned: 'text-home-text-primary',
    elsewhere: 'text-home-text-secondary',
};

/** What each band is called. Read inside a render so it follows the language toggle. */
const bandLabel = (band: TaskBand): string => {
    switch (band) {
        case 'overdue':
            return strings.planning.tasks.band.overdue;
        case 'dueToday':
            return strings.planning.tasks.band.dueToday;
        case 'mine':
            return strings.planning.tasks.band.mine;
        case 'unassigned':
            return strings.planning.tasks.band.unassigned;
        case 'elsewhere':
            return strings.planning.tasks.band.elsewhere;
    }
};

/** The date chip's tone and mark, both carrying the same fact so neither is alone. */
const dateChip = (card: TaskCard, locale: Locale): { tone: ChipTone; icon: IconName; text: string } => {
    if (!hasDueDate(card.entry)) {
        return { tone: 'neutral', icon: 'calendar', text: strings.planning.tasks.noDate };
    }

    const day = formatDay(card.entry.due, locale);
    const text = format(strings.planning.tasks.wantedBy, { day });

    if (card.entry.isOverdue) return { tone: 'overdue', icon: 'clock', text };
    if (card.entry.isDueToday) return { tone: 'due', icon: 'sun', text };
    return { tone: 'neutral', icon: 'calendar', text };
};

/** One task, with everything that can be done to it beside it rather than behind a menu. */
const TaskCardView = ({
    card,
    locale,
    canManage,
    ownerName,
    onComplete,
    onOwnershipAction,
    onMove,
    onDrop,
    onReassign,
}: {
    card: TaskCard;
    locale: Locale;
    canManage: boolean;
    ownerName: string;
    onComplete: (card: TaskCard) => void;
    onOwnershipAction: (card: TaskCard, action: OwnershipAction) => void;
    onMove: (card: TaskCard) => void;
    onDrop: (card: TaskCard) => void;
    onReassign: (card: TaskCard) => void;
}) => {
    const date = dateChip(card, locale);
    const ownershipAction = ownershipActionFor(card.entry);

    return (
        <li>
            <Card className='flex flex-col gap-4'>
                <div className='flex min-w-0 flex-col gap-1'>
                    <p className='text-home-body-l font-semibold text-home-text-primary'>
                        {card.entry.title}
                    </p>
                    {card.entry.note && (
                        <p className='text-home-body-s text-home-text-secondary'>
                            {card.entry.note}
                        </p>
                    )}
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                    <Chip tone={date.tone} icon={date.icon}>
                        {date.text}
                    </Chip>
                    <Chip icon='users'>{ownerName}</Chip>
                </div>

                <div
                    role='group'
                    aria-label={format(strings.planning.tasks.actions, {
                        title: card.entry.title,
                    })}
                    className='flex flex-wrap items-center gap-2'
                >
                    <Button
                        variant='success'
                        size='child'
                        iconLeft='check'
                        loading={card.busyAction === 'complete'}
                        disabled={card.busy}
                        onClick={() => onComplete(card)}
                    >
                        {strings.planning.tasks.done}
                    </Button>

                    {ownershipAction && (
                        <Button
                            variant='secondary'
                            size='child'
                            iconLeft='users'
                            loading={card.busyAction === 'take'}
                            disabled={card.busy}
                            className='max-w-full whitespace-normal'
                            onClick={() => onOwnershipAction(card, ownershipAction)}
                        >
                            {ownershipAction === 'take'
                                ? strings.planning.tasks.take
                                : strings.planning.tasks.release}
                        </Button>
                    )}

                    {/* ⚠ Outside the `canManage` fence below, on purpose. Moving a day is the
                        household saying when it now expects to get to something; dropping and
                        handing on are work changing hands, which is what D1 puts with the parent.
                        Fenced in with those two, this would leave a child with no exit from an
                        overdue row that is not lying that the thing was done. */}
                    <Button
                        size='child'
                        iconLeft='calendar'
                        disabled={card.busy}
                        onClick={() => onMove(card)}
                    >
                        {strings.planning.tasks.move}
                    </Button>

                    {canManage && (
                        <>
                            <Button
                                size='md'
                                iconLeft='minus'
                                loading={card.busyAction === 'drop'}
                                disabled={card.busy}
                                onClick={() => onDrop(card)}
                            >
                                {strings.planning.tasks.drop}
                            </Button>
                            <Button
                                size='md'
                                iconLeft='users'
                                disabled={card.busy}
                                onClick={() => onReassign(card)}
                            >
                                {strings.planning.tasks.reassign}
                            </Button>
                        </>
                    )}
                </div>
            </Card>
        </li>
    );
};

/**
 * The household's mental load, in the bands a person reads it in.
 *
 * `Drop` and `Reopen` sit in the open beside `Done`, not behind an overflow menu, and that placement
 * is the design rather than a layout accident. Without a blessed way to say "this no longer needs
 * doing", the only exits from a board are lying that something was done or leaving it to rot — and a
 * board full of rot is a board nobody reads.
 *
 * The board carries no figures. There is no "3 overdue", no badge and no per-member total: overdue
 * is a tone and a mark on the cards that are, said once, to somebody who almost certainly already
 * knows.
 */
export const TaskBoardView = ({
    groups,
    scope,
    locale,
    loading,
    hasNoAnswer,
    onTryAgain,
    canManage,
    ownerNames,
    problems,
    undo,
    onScopeChange,
    onNewTask,
    onComplete,
    onOwnershipAction,
    onMove,
    onDrop,
    onReassign,
    onReopen,
    onDismissUndo,
    sheets,
}: TaskBoardViewProps) => (
    <>
        <PageHeader
            title={strings.planning.tasks.title}
            subtitle={strings.planning.tasks.subtitle}
            actions={
                <Button variant='primary' size='lg' iconLeft='plus' onClick={onNewTask}>
                    {strings.planning.tasks.newTask}
                </Button>
            }
        />

        <Toolbar ariaLabel={strings.planning.tasks.scope.label}>
            <Button
                pill
                variant={scope === 'mine' ? 'primary' : 'secondary'}
                aria-pressed={scope === 'mine'}
                onClick={() => onScopeChange('mine')}
            >
                {strings.planning.tasks.scope.mine}
            </Button>
            <Button
                pill
                variant={scope === 'household' ? 'primary' : 'secondary'}
                aria-pressed={scope === 'household'}
                onClick={() => onScopeChange('household')}
            >
                {strings.planning.tasks.scope.household}
            </Button>
        </Toolbar>

        {problems.length > 0 && (
            <div role='alert' className='flex flex-col gap-1'>
                {problems.map(problem => (
                    <p key={problem} className='text-home-body font-medium text-home-overdue-ink'>
                        {problem}
                    </p>
                ))}
            </div>
        )}

        {undo && (
            <Card
                tone='subtle'
                className='flex flex-wrap items-center justify-between gap-3'
                role='status'
            >
                <span className='min-w-0 truncate text-home-body text-home-text-secondary'>
                    {undo.title}
                </span>
                <span className='flex shrink-0 items-center gap-2'>
                    <Button size='md' iconLeft='undo' onClick={onReopen}>
                        {strings.planning.tasks.reopen}
                    </Button>
                    <Button variant='ghost' size='md' iconLeft='x' onClick={onDismissUndo}>
                        {strings.common.close}
                    </Button>
                </span>
            </Card>
        )}

        {hasNoAnswer && (
            <NoAnswerNotice
                message={strings.common.noAnswer.child.line}
                stale={!isBoardClear(groups)}
                onTryAgain={onTryAgain}
                size='child'
            />
        )}

        {loading && !hasNoAnswer && (
            <EmptyState icon='clock' title={strings.planning.tasks.loading} />
        )}

        {/* ⚠ `!hasNoAnswer` as well as `!loading`. This branch does not merely say the board is
            empty, it CELEBRATES — `tone='celebrate'`, a sparkle. Telling a household that everything
            is done, on the strength of a query that never came back, is the confident false
            statement rather than the honest blank. */}
        {!loading && !hasNoAnswer && isBoardClear(groups) && (
            <EmptyState
                icon='sparkle'
                tone='celebrate'
                size='lg'
                title={strings.planning.tasks.empty}
                description={strings.planning.tasks.emptyHelp}
            />
        )}

        {bandsWithTasks(groups).map(band => (
            <section key={band} className='flex flex-col gap-3'>
                <h2
                    className={cn(
                        'flex items-center gap-2 text-home-title-s font-bold',
                        bandHeadingTones[band]
                    )}
                >
                    <Icon name={bandIcons[band]} size={22} strokeWidth={2.2} />
                    {bandLabel(band)}
                </h2>
                <PlainList className='flex flex-col gap-3'>
                    {groups[band].map(card => (
                        <TaskCardView
                            key={card.id}
                            card={card}
                            locale={locale}
                            canManage={canManage}
                            ownerName={ownerNames[card.id] ?? strings.planning.tasks.nobody}
                            onComplete={onComplete}
                            onOwnershipAction={onOwnershipAction}
                            onMove={onMove}
                            onDrop={onDrop}
                            onReassign={onReassign}
                        />
                    ))}
                </PlainList>
            </section>
        ))}

        {sheets}
    </>
);

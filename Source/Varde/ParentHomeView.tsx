import type { ReactNode } from 'react';

import {
    Avatar,
    Button,
    Card,
    Chip,
    CoinAmount,
    EmptyState,
    Icon,
    NoAnswerNotice,
    PageHeader,
    PlainList,
    type IconName,
} from 'Components';
import strings, { format, type Locale } from 'Strings';

import {
    formatDay,
    type DueTaskLine,
    type HomeRow,
    type MoneyRow,
    type OwedLine,
    type ParentHome,
    type TasksRow,
    type UnreadRow,
} from './parentHomeState';

/** Props for {@link ParentHomeView}. */
export interface ParentHomeViewProps {
    /** The rows to draw, already decided. */
    home: ParentHome;
    /** The language being rendered, for date formatting. */
    locale: Locale;
    /** Something is still out, and is still plausibly coming. */
    isLoading: boolean;
    /**
     * Something has stopped coming.
     *
     * ⚠ Separate from `isLoading` because on this screen the two must draw differently. A row with
     * nothing in it is not drawn, so a query that never answered and a loop that is closed look
     * identical — which makes an outage read as good news. This is the only thing that can say
     * otherwise, and it is drawn *beside* whatever did arrive rather than instead of it.
     */
    unreachable: boolean;
    /** Asks all three queries again. */
    onTryAgain: () => void;
    /** Opens the payout queue. */
    onOpenPayouts: () => void;
    /** Opens the inbox, which lives on the household shell. */
    onOpenInbox: () => void;
    /** Opens the household task board. */
    onOpenTasks: () => void;
}

/**
 * One row of the home.
 *
 * Every row is the same object: a heading with a mark, an optional figure on the right, the lines
 * themselves, and one control that opens the screen where the work is done. The home never acts — it
 * is a way in, and a row that could settle money or tick a task would be a second, thinner version of
 * a screen that already exists and would drift from it.
 */
const HomeRowCard = ({
    icon,
    title,
    figure,
    action,
    onAction,
    children,
}: {
    icon: IconName;
    title: string;
    figure?: ReactNode;
    action: string;
    onAction: () => void;
    children: ReactNode;
}) => (
    <Card padding='md' className='flex flex-col gap-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
            <h2 className='flex min-w-0 items-center gap-3 text-home-title-s font-bold text-home-text-primary'>
                <Icon name={icon} size={24} className='shrink-0 text-home-text-secondary' />
                <span className='min-w-0 truncate'>{title}</span>
            </h2>
            {figure}
        </div>

        {children}

        <div className='flex'>
            <Button variant='secondary' size='lg' iconRight='chevron-right' onClick={onAction}>
                {action}
            </Button>
        </div>
    </Card>
);

/** One line between two others, with the hairline that separates them. */
const rowLineClasses =
    'flex flex-wrap items-center justify-between gap-3 border-t border-home-border-subtle pt-3 first:border-t-0 first:pt-0';

/**
 * One member the household owes.
 *
 * Name, amount, and the day of the oldest chore behind it — the exact line `NEURODIVERGENCE.md` §4.7
 * asks for, and nothing beyond it. No age, no colour that changes with time, no ordering by size.
 */
const OwedRowLine = ({ line, locale }: { line: OwedLine; locale: Locale }) => {
    const oldest = formatDay(line.oldest, locale);

    return (
        <li className={rowLineClasses}>
            <span className='flex min-w-0 items-center gap-3'>
                <Avatar name={line.name} avatar={line.avatar} seed={line.id} size='sm' />
                <span className='min-w-0'>
                    <span className='block truncate text-home-body font-semibold text-home-text-primary'>
                        {line.name}
                    </span>
                    {oldest && (
                        <span className='block text-home-body-s text-home-text-secondary'>
                            {format(strings.household.home.money.oldest, { day: oldest })}
                        </span>
                    )}
                </span>
            </span>
            <CoinAmount amount={line.amount} size='md' tone='plain' />
        </li>
    );
};

/**
 * One task whose day has come.
 *
 * The chip carries both the tone and its icon, which is the redundant channel that keeps the screen
 * readable with the colour removed. An unowned task says so — the mental-load failure is never the
 * job somebody owns.
 */
const DueTaskRowLine = ({ line, locale }: { line: DueTaskLine; locale: Locale }) => {
    const day = formatDay(line.due, locale);

    return (
        <li className={rowLineClasses}>
            <span className='min-w-0 truncate text-home-body text-home-text-primary'>
                {line.title}
            </span>
            <span className='flex flex-wrap items-center gap-2'>
                {line.isUnassigned && <Chip size='sm'>{strings.planning.tasks.nobody}</Chip>}
                {line.isOverdue ? (
                    <Chip tone='overdue' icon='bell' size='sm'>
                        {format(strings.planning.tasks.wantedBy, { day })}
                    </Chip>
                ) : (
                    <Chip tone='due' icon='circle' size='sm'>
                        {strings.planning.tasks.band.dueToday}
                    </Chip>
                )}
            </span>
        </li>
    );
};

const MoneyRowCard = ({
    row,
    locale,
    onOpen,
}: {
    row: MoneyRow;
    locale: Locale;
    onOpen: () => void;
}) => {
    const copy = strings.household.home.money;

    return (
        <HomeRowCard
            icon='hand-coins'
            title={copy.title}
            // Pending tone, dashed rather than solid: Varde never pretends money has moved.
            figure={<CoinAmount amount={row.total} size='lg' tone='pending' />}
            action={copy.action}
            onAction={onOpen}
        >
            <PlainList ariaLabel={copy.title} className='flex flex-col gap-3'>
                {row.lines.map(line => (
                    <OwedRowLine key={line.id} line={line} locale={locale} />
                ))}
            </PlainList>
        </HomeRowCard>
    );
};

const UnreadRowCard = ({ row, onOpen }: { row: UnreadRow; onOpen: () => void }) => {
    const copy = strings.household.home.unread;

    return (
        <HomeRowCard
            icon='inbox'
            title={copy.title}
            action={copy.action}
            onAction={onOpen}
        >
            <p className='text-home-body-l text-home-text-secondary'>
                {row.count === 1 ? copy.one : format(copy.many, { count: row.count })}
            </p>
        </HomeRowCard>
    );
};

const TasksRowCard = ({
    row,
    locale,
    onOpen,
}: {
    row: TasksRow;
    locale: Locale;
    onOpen: () => void;
}) => {
    const copy = strings.household.home.tasks;

    return (
        <HomeRowCard icon='list' title={copy.title} action={copy.action} onAction={onOpen}>
            <PlainList ariaLabel={copy.title} className='flex flex-col gap-3'>
                {row.lines.map(line => (
                    <DueTaskRowLine key={line.id} line={line} locale={locale} />
                ))}
            </PlainList>
            {row.more > 0 && (
                <p className='text-home-body-s text-home-text-tertiary'>
                    {format(copy.more, { count: row.more })}
                </p>
            )}
        </HomeRowCard>
    );
};

/**
 * The parent home.
 *
 * ⚠ Three rows, and the rule that governs all three is in `parentHomeState.ts`: nothing here is about
 * a child, and everything here is a thing the reader has not done yet. A fourth row summarising how
 * somebody is doing is the change this screen exists to refuse.
 *
 * An empty home is drawn in the celebrate tone, not as a grey absence. Nothing owed, nothing unread
 * and nothing come due is the best state this screen can report, and it is also the state a household
 * that is on top of things will see most days.
 */
export const ParentHomeView = ({
    home,
    locale,
    isLoading,
    unreachable,
    onTryAgain,
    onOpenPayouts,
    onOpenInbox,
    onOpenTasks,
}: ParentHomeViewProps) => {
    const copy = strings.household.home;

    const rowFor = (row: HomeRow) => {
        switch (row.kind) {
            case 'money':
                return <MoneyRowCard key={row.kind} row={row} locale={locale} onOpen={onOpenPayouts} />;
            case 'unread':
                return <UnreadRowCard key={row.kind} row={row} onOpen={onOpenInbox} />;
            case 'tasks':
                return <TasksRowCard key={row.kind} row={row} locale={locale} onOpen={onOpenTasks} />;
        }
    };

    return (
        <div className='flex flex-col gap-6'>
            <PageHeader title={copy.title} subtitle={copy.subtitle} />

            {/* Above the rows, and drawn whether or not anything else is. A partial failure still
                has rows worth reading — this says which of them cannot be trusted to be the whole
                list, without throwing away what did arrive. */}
            {unreachable && <NoAnswerNotice onTryAgain={onTryAgain} />}

            {/* Only while the first answers are still out. Once anything has arrived, an empty home
                is a result rather than a wait, and flashing "Loading…" over it would hide the one
                state worth celebrating behind a spinner. */}
            {isLoading && home.isClear ? (
                <EmptyState icon='clock' size='lg' title={strings.parent.shared.loading} />
            ) : home.isClear && !unreachable ? (
                /* ⚠ `!unreachable` is load-bearing. An empty home is this screen's best outcome and
                   it is drawn as a celebration — so congratulating a parent on having nothing left
                   to do, on the strength of three queries that never came back, is the confident
                   false statement in its most cheerful form. It is the same trap the inbox and the
                   task board were caught in, and here it was reachable with ONE query blocked. */
                <EmptyState
                    icon='sparkle'
                    tone='celebrate'
                    size='lg'
                    title={copy.clear.title}
                    description={copy.clear.description}
                />
            ) : (
                <div className='flex flex-col gap-5'>{home.rows.map(rowFor)}</div>
            )}
        </div>
    );
};

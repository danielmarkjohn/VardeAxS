import type { ReactNode } from 'react';

import {
    Button,
    Card,
    cn,
    EmptyState,
    Icon,
    NoAnswerNotice,
    PageHeader,
    PlainList,
} from 'Components';
import strings, { format } from 'Strings';

import type { ListSummary } from './listsState';

/** Props for {@link ListsView}. */
export interface ListsViewProps {
    /** Every active list, already resolved into rows. */
    readonly summaries: readonly ListSummary[];
    /** The first query has not answered yet, and still might. */
    readonly loading: boolean;
    /**
     * The query stopped answering, so no lists are coming.
     *
     * ⚠ Distinct from `problems`, which carries what the SERVER said. This is the case where it said
     * nothing at all — see `queryReachState.ts`. Conflating them would put an invented sentence in a
     * slot reserved for the server's own localized words.
     */
    readonly hasNoAnswer: boolean;
    /** Asks the house for the lists again. */
    readonly onTryAgain: () => void;
    /** What went wrong, already localized by the server. */
    readonly problems: readonly string[];
    /** Opens a list. */
    readonly onOpen: (summary: ListSummary) => void;
    /** Opens the sheet that starts a list. */
    readonly onStartList: () => void;
    /** The sheet, rendered by the page so this stays props-only. */
    readonly sheet?: ReactNode;
}

/** What one row says about how much is left on it. */
const countFor = (summary: ListSummary): string => {
    if (summary.isBare) return strings.planning.lists.nothingOnIt;
    if (summary.isAllTicked) return strings.planning.lists.allTicked;
    if (summary.outstanding === 1) return strings.planning.lists.oneOutstanding;
    return format(strings.planning.lists.outstanding, { count: summary.outstanding });
};

/**
 * Every list the household is keeping.
 *
 * One big card per list, and the card is the target rather than a link inside it: this screen is
 * opened one-handed on the way into a shop, and a row whose tappable part is the six characters of
 * its title is a row that gets missed. The icon carries the list's kind — the whole job of
 * `ListKind` — so "Rema" and "Byggern" are distinguishable at arm's length without being read.
 */
export const ListsView = ({
    summaries,
    loading,
    hasNoAnswer,
    onTryAgain,
    problems,
    onOpen,
    onStartList,
    sheet,
}: ListsViewProps) => (
    <>
        <PageHeader
            title={strings.planning.lists.title}
            actions={
                <Button variant='primary' size='lg' iconLeft='plus' onClick={onStartList}>
                    {strings.planning.lists.newList}
                </Button>
            }
        />

        {problems.length > 0 && (
            <div role='alert' className='flex flex-col gap-1'>
                {problems.map(problem => (
                    <p key={problem} className='text-home-body font-medium text-home-overdue-ink'>
                        {problem}
                    </p>
                ))}
            </div>
        )}

        {/* Above whatever else is drawn, and it replaces the spinner rather than sitting over it:
            two lines saying "still coming" and "not coming" at once is worse than either. */}
        {hasNoAnswer && (
            <NoAnswerNotice
                message={strings.common.noAnswer.child.line}
                stale={summaries.length > 0}
                onTryAgain={onTryAgain}
                size='child'
            />
        )}

        {loading && !hasNoAnswer && (
            <EmptyState icon='clock' title={strings.planning.lists.loading} />
        )}

        {/* ⚠ `!hasNoAnswer` as well as `!loading`. `ActiveLists`'s default value is `[]`, so an
            unanswered query and a household that keeps no lists are the same array — and this
            branch offers to start one, which reads as a statement that there are none. */}
        {!loading && !hasNoAnswer && summaries.length === 0 && (
            <EmptyState
                icon='basket'
                size='lg'
                title={strings.planning.lists.empty}
                description={strings.planning.lists.emptyHelp}
                action={
                    <Button variant='primary' size='child' iconLeft='plus' onClick={onStartList}>
                        {strings.planning.lists.newList}
                    </Button>
                }
            />
        )}

        {summaries.length > 0 && (
            <PlainList className='flex flex-col gap-3'>
                {summaries.map(summary => (
                    <li key={summary.id}>
                        <Card padding='none' interactive>
                            <button
                                type='button'
                                aria-label={format(strings.planning.lists.open, {
                                    title: summary.title,
                                })}
                                onClick={() => onOpen(summary)}
                                className={cn(
                                    'flex min-h-tap-child w-full items-center gap-4 rounded-home-xl px-5 py-4 text-left',
                                    'home-focus-ring active:scale-[0.99]'
                                )}
                            >
                                <Icon
                                    name={summary.icon}
                                    size={32}
                                    strokeWidth={2.2}
                                    className='shrink-0 text-home-primary-700'
                                />
                                <span className='flex min-w-0 flex-1 flex-col'>
                                    <span className='truncate text-home-title-s font-bold text-home-text-primary'>
                                        {summary.title}
                                    </span>
                                    <span
                                        className={cn(
                                            'text-home-body-s',
                                            summary.isAllTicked
                                                ? 'text-home-done-ink'
                                                : 'text-home-text-secondary'
                                        )}
                                    >
                                        {countFor(summary)}
                                    </span>
                                </span>
                                <Icon
                                    name='chevron-right'
                                    size={24}
                                    className='shrink-0 text-home-text-tertiary'
                                />
                            </button>
                        </Card>
                    </li>
                ))}
            </PlainList>
        )}

        {sheet}
    </>
);

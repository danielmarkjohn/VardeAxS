import { Button, Card, EmptyState, PageHeader, PlainList, errorText, helperText } from 'Components';
import { formatDay } from 'Locales/dates';
import type { Locale } from 'Locales/Strings';
import strings from 'Strings';

import type { UpkeepCard, UpkeepGroups } from './upkeepState';

/*
 * The list of what the house looks after.
 *
 * No `PageShell` here: `AppShell` already draws one around every route under `/parent`, and it is
 * the one that decides the variant — the kiosk shell does not scroll and this is a list.
 *
 * ⚠ **Nothing on this screen may say how far past anything is.** No count beside a heading, no
 * "N months late", no red. The wants-doing group carries the same weight as the resting one and is
 * merely first, because being first is what makes the screen useful and colour is what would make it
 * a verdict. `home-overdue-*` tokens exist and are used by the task board, which is about promises a
 * person made; nothing here was promised, so none of them appear.
 */

/** What one row needs from the screen around it. */
interface UpkeepRowProps {
    /** The thing. */
    readonly card: UpkeepCard;
    /** The language being rendered, for the date. */
    readonly locale: Locale;
    /** Whether this row's doing is in flight. */
    readonly busy: boolean;
    /** Records that it has been seen to. */
    readonly onSeeTo: (card: UpkeepCard) => void;
    /** Stops the household looking after it. */
    readonly onLetGo: (card: UpkeepCard) => void;
}

const UpkeepRow = ({ card, locale, busy, onSeeTo, onLetGo }: UpkeepRowProps) => {
    const c = strings.upkeep.card;

    return (
        <li>
            <Card padding='md'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                    <div className='flex flex-col gap-1'>
                        <h3 className='text-home-body-l font-semibold text-home-text-primary'>
                            {card.title}
                        </h3>
                        <p className={helperText}>
                            {card.lastSeenOn
                                ? `${c.lastDone} ${formatDay(card.lastSeenOn, locale)}`
                                : c.neverDone}
                        </p>
                        <p className={helperText}>
                            {c.aboutEvery.replace('{months}', String(card.cadence))}
                        </p>
                    </div>

                    <div className='flex flex-wrap items-center gap-2'>
                        <Button
                            variant='primary'
                            iconLeft='check'
                            loading={busy}
                            onClick={() => onSeeTo(card)}
                        >
                            {c.seeToIt}
                        </Button>
                        <Button variant='ghost' iconLeft='box' onClick={() => onLetGo(card)}>
                            {c.letGo}
                        </Button>
                    </div>
                </div>
            </Card>
        </li>
    );
};

/** What the upkeep screen renders. */
export interface UpkeepViewProps {
    /** The two groups, already split and ordered. */
    readonly groups: UpkeepGroups;
    /** Whether the household has written anything down at all. */
    readonly nothingWrittenDown: boolean;
    /** The language being rendered. */
    readonly locale: Locale;
    /** The thing whose doing is in flight, if any. */
    readonly busyId: string | undefined;
    /** What a refused command said, in the server's own words. */
    readonly problems: readonly string[];
    /** Opens the form. */
    readonly onNew: () => void;
    /** Records that something has been seen to. */
    readonly onSeeTo: (card: UpkeepCard) => void;
    /** Stops the household looking after something. */
    readonly onLetGo: (card: UpkeepCard) => void;
}

/**
 * The things the household looks after, in two groups.
 *
 * @param props What to draw.
 * @returns The screen.
 */
export const UpkeepView = ({
    groups,
    nothingWrittenDown,
    locale,
    busyId,
    problems,
    onNew,
    onSeeTo,
    onLetGo,
}: UpkeepViewProps) => {
    const u = strings.upkeep;

    const rows = (cards: readonly UpkeepCard[]) => (
        <PlainList className='flex flex-col gap-3'>
            {cards.map(card => (
                <UpkeepRow
                    key={card.id}
                    card={card}
                    locale={locale}
                    busy={busyId === card.id}
                    onSeeTo={onSeeTo}
                    onLetGo={onLetGo}
                />
            ))}
        </PlainList>
    );

    return (
        <>
            <PageHeader
                title={u.title}
                subtitle={u.subtitle}
                actions={
                    <Button variant='primary' iconLeft='plus' onClick={onNew}>
                        {u.add.open}
                    </Button>
                }
            />

            {problems.length > 0 && (
                <PlainList className='flex flex-col gap-1'>
                    {problems.map(problem => (
                        <li key={problem} className={errorText}>
                            {problem}
                        </li>
                    ))}
                </PlainList>
            )}

            {nothingWrittenDown ? (
                <EmptyState
                    icon='wrench'
                    title={u.empty.title}
                    description={u.empty.description}
                    size='lg'
                    action={
                        <Button variant='primary' iconLeft='plus' onClick={onNew}>
                            {u.add.open}
                        </Button>
                    }
                />
            ) : (
                <div className='flex flex-col gap-6'>
                    {groups.wantsDoing.length > 0 && (
                        <section className='flex flex-col gap-3'>
                            <h2 className='text-home-body-l font-semibold text-home-text-primary'>
                                {u.groups.wantsDoing}
                            </h2>
                            {rows(groups.wantsDoing)}
                        </section>
                    )}

                    {groups.resting.length > 0 && (
                        <section className='flex flex-col gap-3'>
                            <h2 className='text-home-body-l font-semibold text-home-text-secondary'>
                                {u.groups.resting}
                            </h2>
                            {rows(groups.resting)}
                        </section>
                    )}
                </div>
            )}
        </>
    );
};

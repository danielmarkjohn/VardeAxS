import { Card, cn, EmptyState, Icon, PlainList, pressable, transitionFast } from 'Components';
import strings, { format } from 'Strings';

import { DishTagChips } from '../DishTagChips';
import type { TonightRow, TonightShortlist } from './tonightState';

/** Props for {@link TonightView}. */
export interface TonightViewProps {
    /** The shortlist, already resolved by `tonightShortlistOf`. */
    shortlist: TonightShortlist;
    /**
     * Draw the rows as controls that put a dish on tonight.
     *
     * A rendering hint and nothing else — `Plan` carries its own `Roles` on the server, so a child
     * who reached it anyway would be refused there. A child still reads the shortlist, because
     * "what's for dinner" is hers to ask and proposing the soup nobody remembered is the feature
     * working.
     */
    canPlan: boolean;
    /** The dish a `Plan` is in flight for, if any. */
    busyDishId?: string;
    /** The dish just put on tonight, so the tap is answered by something other than silence. */
    plannedName?: string;
    /** A command that came back refused, in the server's words. */
    error?: string;
    /** Called when a parent picks a dish for tonight. */
    onPlan: (row: TonightRow) => void;
}

/**
 * How long it has been, under the name.
 *
 * ⚠ Never a number for a dish that has never been cooked. `since` carries the band as a locale key
 * precisely so this component cannot reach `weeks` on a row where it means nothing.
 */
const SinceLine = ({ row }: { row: TonightRow }) => {
    const since = strings.kitchen.tonight.since;

    if (row.since === undefined) return undefined;

    return (
        <span className='block text-home-caption text-home-text-tertiary'>
            {row.since === 'weeks' ? format(since.weeks, { weeks: row.weeks }) : since[row.since]}
        </span>
    );
};

/** The name, the gap and the chips — the same body whether or not the row is tappable. */
const RowBody = ({ row }: { row: TonightRow }) => (
    <span className='block min-w-0'>
        <span className='block text-home-body-l font-bold text-home-text-primary'>{row.name}</span>
        <SinceLine row={row} />
        <DishTagChips tags={row.tags} className='mt-1.5 flex flex-wrap gap-1' />
    </span>
);

/**
 * One dinner on the shortlist.
 *
 * The **whole row** is the control, at `tap-child` height, rather than a button parked on the right
 * of it. This screen is opened by somebody who is tired and standing up, and the largest target that
 * fits is the one the design brief asks for; a 44 px button beside 200 px of dead card is the same
 * screen with most of it wasted.
 */
const OptionRow = ({
    row,
    canPlan,
    busy,
    onPlan,
}: {
    row: TonightRow;
    canPlan: boolean;
    busy: boolean;
    onPlan: () => void;
}) => {
    if (!canPlan) {
        return <li className='rounded-home-lg bg-home-subtle px-4 py-3'>{<RowBody row={row} />}</li>;
    }

    return (
        <li>
            <button
                type='button'
                disabled={busy}
                onClick={onPlan}
                aria-label={format(strings.kitchen.tonight.planItLabel, { name: row.name })}
                className={cn(
                    'flex w-full min-h-tap-child items-center justify-between gap-3 text-left',
                    'rounded-home-lg border-2 border-transparent bg-home-subtle px-4 py-3',
                    'home-focus-ring hover:border-home-primary-500 disabled:opacity-60',
                    transitionFast,
                    pressable
                )}
            >
                <RowBody row={row} />
                <Icon name='plus' size={28} className='shrink-0 text-home-primary-700' />
            </button>
        </li>
    );
};

/**
 * What the household could have tonight without anybody standing over it.
 *
 * Presentational and total: everything it draws is a function of its props. The query and the one
 * command live in `TonightPanel`; every decision about what a row *says* lives in `tonightState`.
 *
 * ── Why there is no filter on this panel ─────────────────────────────────────────────────────────
 *
 * Because the panel *is* the filter. `Attention.MakesItself` is applied on the server and named in
 * the heading, so the screen answers before anybody operates anything — which is the whole brief: it
 * is read by somebody who is tired, at half past five, holding something else. A control row above a
 * list of five dinners would be asking that person to configure a question they already asked by
 * walking into the kitchen.
 *
 * For the same reason no row carries a "makes itself" chip. Every row has the tag; printing it five
 * times says nothing five times. `Effort` and the proteins do vary between rows, so those are drawn.
 *
 * ⚠ **Nothing here is ranked, scored or coloured by how overdue it is.** The order carries the
 * whole of what the rule has to say, and `LastHad` stops at `notForAWhile` and `plentyOfLately`
 * exactly as `ObservationKind` does — a badge, a warning tone or a "you have not had this in ages"
 * would put back the verdict those enums were shaped to keep out.
 */
export const TonightView = ({
    shortlist,
    canPlan,
    busyDishId,
    plannedName,
    error,
    onPlan,
}: TonightViewProps) => {
    const tonight = strings.kitchen.tonight;

    return (
        <Card padding='md' className='flex flex-col gap-3'>
            <h2 className='text-home-title-s font-bold text-home-text-primary'>{tonight.heading}</h2>

            {shortlist.state === 'loading' && (
                <EmptyState size='sm' icon='clock' title={tonight.loading} />
            )}

            {shortlist.state === 'book-empty' && (
                <p className='text-home-body text-home-text-secondary'>{tonight.bookEmpty}</p>
            )}

            {shortlist.state === 'nothing-tagged' && (
                <p className='text-home-body text-home-text-secondary'>{tonight.nothingTagged}</p>
            )}

            {shortlist.state === 'offered' && (
                <>
                    {canPlan && (
                        <p className='text-home-body-s text-home-text-tertiary'>{tonight.tapToPlan}</p>
                    )}

                    <PlainList ariaLabel={tonight.heading} className='flex flex-col gap-2'>
                        {shortlist.rows.map(row => (
                            <OptionRow
                                key={row.key}
                                row={row}
                                canPlan={canPlan}
                                busy={busyDishId === row.dishId}
                                onPlan={() => onPlan(row)}
                            />
                        ))}
                    </PlainList>
                </>
            )}

            {/* The tap has to be answered by something. The week underneath re-reads itself, but on
                the wall tablet the grid is one focused day and that day may not be today. */}
            {plannedName !== undefined && !error && (
                <p role='status' className='text-home-body-s text-home-text-secondary'>
                    {format(tonight.planned, { name: plannedName })}
                </p>
            )}

            {error !== undefined && (
                <p role='alert' className='text-home-body-s font-medium text-home-overdue-ink'>
                    {error}
                </p>
            )}
        </Card>
    );
};

import { Button, Card, Chip, EmptyState, Icon, PageHeader, cn, errorText } from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { eventKindIconFor, eventKindKeyFor, ownerFor, type MemberLike } from '../../calendarState';
import {
    dayHeadingText,
    eventKindText,
    occurrenceTimeText,
    ownerText,
    recurrenceText,
} from '../../calendarText';
import type { EventDetailView as EventDetail, MoveView } from './eventDetailState';

/** Props for {@link EventDetailScreen}. */
export interface EventDetailViewProps {
    /** The entry, already decided by `buildEventDetail`. */
    readonly detail: EventDetail;
    /** Its move history, already decided by `buildMoves`. */
    readonly moves: readonly MoveView[];
    /** Everybody in the household, so the owner can be named. */
    readonly members: readonly MemberLike[];
    /** Which surface is being drawn. */
    readonly surface: SurfaceMode;
    /** Whether the cancel confirmation is showing. */
    readonly confirmingCancel: boolean;
    /** Whether a command is in flight. */
    readonly busy: boolean;
    /** What the server said when it refused. Rendered verbatim. */
    readonly problems: readonly string[];
    /** Goes back to where the entry was opened from. */
    readonly onBack: () => void;
    /** Opens or closes the cancel confirmation. */
    readonly onConfirmCancel: (confirming: boolean) => void;
    /** Calls the entry off. */
    readonly onCancel: () => void;
    /** Opens the sheet that moves the entry to another day or time. */
    readonly onMove: () => void;
    /** Opens the sheet that changes when the entry comes back. */
    readonly onRecur: () => void;
}

/** One labelled fact about the entry. */
const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className='flex flex-col gap-1'>
        <dt className='text-home-body-s font-bold text-home-text-tertiary'>{label}</dt>
        <dd className='text-home-body text-home-text-primary'>{children}</dd>
    </div>
);

/**
 * One entry, and what has moved about it.
 *
 * ⚠ The move history is drawn as a fact about the *entry* and never about a person. `CALENDAR.md`
 * §2: *"A moved entry is a change a family notices. Somebody has already arranged a lift around
 * Thursday."* — so the old day is shown, prominently. `EventCancelled` carries nothing at all, so
 * there is no "cancelled by" chip here and no field to hang one on.
 *
 * The cancel control asks once, and the confirmation says what will be true afterwards rather than
 * asking a question whose only acceptable answer is yes. It also says, before the tap and not
 * after, that there is no way back: putting the entry on again means writing it again.
 */
export const EventDetailScreen = ({
    detail,
    moves,
    members,
    surface,
    confirmingCancel,
    busy,
    problems,
    onBack,
    onConfirmCancel,
    onCancel,
    onMove,
    onRecur,
}: EventDetailViewProps) => {
    const kiosk = surface === 'kiosk';
    const copy = strings.calendar.event;
    const owner = ownerFor(detail.owner, members);
    const kind = eventKindKeyFor(detail.kind);
    const repeats = recurrenceText(detail.repeatsOn, detail.repeatsEvery, detail.repeatsUntil);

    if (!detail.exists) {
        return (
            <>
                <PageHeader title={strings.calendar.nav.event} onBack={onBack} />
                <EmptyState icon='calendar' size='lg' title={copy.missing} />
            </>
        );
    }

    return (
        <>
            <PageHeader
                title={detail.title}
                subtitle={dayHeadingText(detail.date)}
                size={kiosk ? 'kiosk' : 'md'}
                onBack={onBack}
                leading={
                    <span
                        className={cn(
                            'flex shrink-0 items-center justify-center rounded-home-lg',
                            'bg-home-subtle text-home-text-secondary',
                            kiosk ? 'size-20' : 'size-14'
                        )}
                    >
                        <Icon name={eventKindIconFor(detail.kind)} size={kiosk ? 40 : 28} />
                    </span>
                }
            />

            {detail.isCancelled && (
                <Card tone='subtle' padding='md'>
                    <div className='flex flex-col gap-1'>
                        <p className='flex items-center gap-2 text-home-title-s font-bold text-home-text-primary'>
                            <Icon name='x' size={24} />
                            {copy.cancelled}
                        </p>
                        <p className='text-home-body-s text-home-text-tertiary'>
                            {copy.cancelledHint}
                        </p>
                    </div>
                </Card>
            )}

            <Card padding={kiosk ? 'lg' : 'md'}>
                <dl className='flex flex-col gap-4'>
                    <Fact label={copy.when}>{occurrenceTimeText(detail.time)}</Fact>

                    {kind && (
                        <Fact label={strings.calendar.schedule.kind}>
                            <Chip>{eventKindText(kind)}</Chip>
                        </Fact>
                    )}

                    <Fact label={copy.whose}>{ownerText(owner)}</Fact>

                    {detail.location && <Fact label={copy.where}>{detail.location}</Fact>}

                    {repeats && (
                        <Fact label={copy.repeats}>
                            <Chip icon='repeat'>{repeats}</Chip>
                        </Fact>
                    )}

                    {detail.notes && <Fact label={copy.notes}>{detail.notes}</Fact>}
                </dl>
            </Card>

            <Card padding={kiosk ? 'lg' : 'md'}>
                <div className='flex flex-col gap-3'>
                    <h2
                        className={cn(
                            'font-bold text-home-text-primary',
                            kiosk ? 'text-home-title-m' : 'text-home-title-s'
                        )}
                    >
                        {copy.moved}
                    </h2>
                    {moves.length === 0 ? (
                        <p className='text-home-body text-home-text-tertiary'>{copy.neverMoved}</p>
                    ) : (
                        <ul className='flex flex-col gap-2'>
                            {moves.map(move => (
                                <li
                                    key={move.key}
                                    className='flex items-center gap-2 text-home-body text-home-text-secondary'
                                >
                                    <Icon name='arrow-right' size={20} />
                                    <span>
                                        {format(copy.movedFrom, { day: dayHeadingText(move.from) })}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </Card>

            {detail.canChange && (
                <div className='flex flex-col gap-3'>
                    {confirmingCancel ? (
                        <Card tone='subtle' padding='md'>
                            <div className='flex flex-col gap-3'>
                                <p className='text-home-body text-home-text-primary'>
                                    {strings.calendar.cancel.confirm}
                                </p>
                                <p className='text-home-body-s text-home-text-tertiary'>
                                    {strings.calendar.cancel.hint}
                                </p>
                                <div className='flex flex-wrap items-center gap-3'>
                                    <Button
                                        variant='danger'
                                        size='child'
                                        loading={busy}
                                        onClick={onCancel}
                                    >
                                        {strings.calendar.cancel.save}
                                    </Button>
                                    <Button
                                        variant='ghost'
                                        size='lg'
                                        onClick={() => onConfirmCancel(false)}
                                    >
                                        {strings.common.close}
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    ) : (
                        /*
                         * Three things can be done to an entry that is still on, and all three are
                         * offered to everybody. Which of them *this* member may do to *this* entry is
                         * a validator rule reading `IMemberSession`, answered in the household's
                         * language — a copy of that rule here would be a second rule that has to
                         * agree forever, and only one of the two is translated.
                         *
                         * Moving leads, because it is what a household does most: the surgery rang
                         * and offered Tuesday. Calling it off stays last and stays quiet.
                         */
                        <>
                            <Button
                                variant='primary'
                                size='child'
                                iconLeft='arrow-right'
                                onClick={onMove}
                            >
                                {strings.calendar.move.open}
                            </Button>
                            <Button
                                variant='secondary'
                                size='child'
                                iconLeft='repeat'
                                onClick={onRecur}
                            >
                                {detail.repeats
                                    ? strings.calendar.recur.open
                                    : strings.calendar.recur.start}
                            </Button>
                            <Button
                                variant='secondary'
                                size='child'
                                iconLeft='x'
                                onClick={() => onConfirmCancel(true)}
                            >
                                {strings.calendar.cancel.title}
                            </Button>
                        </>
                    )}
                </div>
            )}

            {problems.length > 0 && (
                <div role='alert' className='flex flex-col gap-1'>
                    {problems.map(problem => (
                        <p key={problem} className={errorText}>
                            {problem}
                        </p>
                    ))}
                </div>
            )}
        </>
    );
};

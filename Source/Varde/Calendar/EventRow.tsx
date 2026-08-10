import { Avatar, Chip, Icon, cn, pressable, transitionFast } from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import type { AgendaEventLike } from './Agenda/agendaState';
import {
    eventKindIconFor,
    eventKindKeyFor,
    occurrenceTimeFor,
    ownerFor,
    type MemberLike,
} from './calendarState';
import { eventKindText, occurrenceTimeText, ownerText } from './calendarText';

/** Props for {@link EventRow}. */
export interface EventRowProps {
    /** The entry to draw, straight off any of the module's read models. */
    readonly event: AgendaEventLike;
    /**
     * Everybody in the household, so an owned entry can carry a face.
     *
     * Optional and safe when empty: an owner the list has not caught up with draws no avatar rather
     * than the wrong one — see `ownerFor`.
     */
    readonly members?: readonly MemberLike[];
    /** Which surface is being drawn. Decides the tap target and the type size, nothing else. */
    readonly surface: SurfaceMode;
    /** Opens the entry. When absent the row is static text rather than a control. */
    readonly onOpen?: () => void;
    /** Extra classes for the row. */
    readonly className?: string;
}

/**
 * One calendar entry, on one day.
 *
 * The module's single `CalendarOccurrence` renderer — the agenda, the week grid and the upcoming
 * strip all draw entries through this, so an entry looks the same wherever a household meets it. It
 * lives in `Calendar/` rather than in `Components/` on purpose: it is feature UI that knows what an
 * `EventKind` is, and the design system is not a dumping ground for things one module needs.
 *
 * Four things are always drawn, and none of them is optional decoration:
 *
 * - **The kind's icon.** `UX.md` §5.4 — remove all colour and the row still parses. Across a
 *   seven-column week the shape is what a reader picks an entry out by, before any word is read.
 * - **The title**, at `text-home-body-s` at the smallest, which is the floor for a child surface.
 * - **The time, or the words for its absence.** Read off `isAllDay`, never off the clock fields.
 * - **Whose it is.** An unowned entry is the household's, and says so.
 *
 * The whole row is one tap target when `onOpen` is given, sized `min-h-tap-child` and never smaller:
 * a child opening her own football training must not have to hit a chevron.
 */
export const EventRow = ({ event, members = [], surface, onOpen, className }: EventRowProps) => {
    const kiosk = surface === 'kiosk';
    const time = occurrenceTimeFor(event);
    const owner = ownerFor(event.owner, members);
    const kind = eventKindKeyFor(event.kind);

    const body = (
        <>
            <span
                className={cn(
                    'flex shrink-0 items-center justify-center rounded-home-md',
                    'bg-home-subtle text-home-text-secondary',
                    kiosk ? 'size-14' : 'size-11'
                )}
            >
                <Icon name={eventKindIconFor(event.kind)} size={kiosk ? 30 : 22} />
            </span>

            <span className='flex min-w-0 flex-1 flex-col gap-0.5 text-left'>
                <span className='flex flex-wrap items-baseline gap-x-3 gap-y-1'>
                    <span
                        className={cn(
                            'min-w-0 font-semibold text-home-text-primary',
                            kiosk ? 'text-home-title-s' : 'text-home-body-l'
                        )}
                    >
                        {event.title}
                    </span>
                    <span
                        className={cn(
                            'font-medium text-home-text-secondary tabular-nums',
                            kiosk ? 'text-home-body-l' : 'text-home-body-s'
                        )}
                    >
                        {occurrenceTimeText(time)}
                    </span>
                </span>

                <span className='flex flex-wrap items-center gap-2'>
                    {kind && <Chip size='sm'>{eventKindText(kind)}</Chip>}
                    {event.location && (
                        <Chip size='sm' icon='map-pin'>
                            {event.location}
                        </Chip>
                    )}
                    {event.isRepeat && (
                        <Chip size='sm' icon='repeat'>
                            {strings.calendar.event.repeats}
                        </Chip>
                    )}
                </span>
            </span>

            <span className='flex shrink-0 items-center gap-2'>
                {owner.kind === 'member' ? (
                    <Avatar
                        name={owner.name}
                        avatar={owner.avatar}
                        seed={owner.memberId}
                        size='sm'
                        ring={false}
                    />
                ) : (
                    <Chip size='sm' tone={owner.kind === 'household' ? 'primary' : 'neutral'}>
                        {ownerText(owner)}
                    </Chip>
                )}
            </span>
        </>
    );

    const shared = cn(
        'flex w-full items-center gap-3 rounded-home-lg border border-home-border-subtle',
        'bg-home-surface px-3',
        kiosk ? 'min-h-tap-kiosk py-3' : 'min-h-tap-child py-2',
        className
    );

    if (!onOpen) {
        return <div className={shared}>{body}</div>;
    }

    return (
        <button
            type='button'
            onClick={onOpen}
            className={cn(shared, pressable, transitionFast, 'home-focus-ring hover:bg-home-subtle')}
        >
            {body}
        </button>
    );
};

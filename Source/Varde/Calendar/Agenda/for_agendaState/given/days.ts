import type {
    AgendaDayLike,
    AgendaEventLike,
    AgendaMealLike,
    AgendaTaskLike,
} from '../../agendaState';

/** The unset `Guid` the backend sends for an entry the household owns. */
export const unsetGuid = '00000000-0000-0000-0000-000000000000';

/** A stable id, so a spec can name the same thing twice. */
export function eventId(ordinal: number): string {
    return `00000000-0000-0000-0000-${ordinal.toString().padStart(12, '0')}`;
}

/**
 * A calendar entry with everything filled in, so a spec states only the field it is about.
 *
 * A plain object rather than a constructed `CalendarOccurrence`: the read model is data-only, so an
 * object literal satisfies the structural shape `agendaState` declares, and building one by hand
 * keeps the specs free of the decorator metadata the deserializer needs and nothing else does.
 */
export const anEvent = (overrides: Partial<AgendaEventLike> = {}): AgendaEventLike => ({
    eventId: eventId(1),
    title: 'Tannlege',
    kind: 1,
    location: '',
    owner: unsetGuid,
    isAllDay: false,
    isRepeat: false,
    startsAt: { hour: 14, minute: 30 },
    endsAt: { hour: 15, minute: 0 },
    ...overrides,
});

/** A planned meal. */
export const aMeal = (overrides: Partial<AgendaMealLike> = {}): AgendaMealLike => ({
    dish: eventId(50),
    name: 'Fiskegrateng',
    kind: 1,
    ...overrides,
});

/** A dated household task. */
export const aTask = (overrides: Partial<AgendaTaskLike> = {}): AgendaTaskLike => ({
    taskId: eventId(90),
    title: 'Sette ut søpla',
    note: '',
    isOverdue: false,
    ...overrides,
});

/** One day of the agenda with nothing on it. */
export const aDay = (overrides: Partial<AgendaDayLike> = {}): AgendaDayLike => ({
    date: { year: 2026, month: 8, day: 11 },
    isToday: false,
    events: [],
    meals: [],
    tasks: [],
    ...overrides,
});

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * One entry, and what has moved about it.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Two read models on one stream, and the split is not a preference. `CalendarEventDetail` maps
 * `EventRescheduled` onto root-level properties with `SetFrom`; a children collection alongside
 * those mappings is the combination that comes back **silently empty**, so the move history is a
 * second read model — `CalendarEventChangeLog` — and this screen reads both.
 *
 * ── The three things this screen may not grow ────────────────────────────────────────────────────
 *
 * **No "cancelled by".** `EventCancelled` carries nothing at all — not who, not when, not why —
 * because *"this app does not keep a record of who changed whose plans"*. There is no field to
 * render and there must be no place made for one.
 *
 * **No uncancel, and no delete.** A cancelled entry drops off every other surface and stays in the
 * log so that "why is there nothing on Tuesday any more" has an answer. If the dentist is back on,
 * the household schedules it again — which is honest, because the surgery gave them a new slot.
 *
 * **No permission checks.** Whether *this* member may move or cancel *that* entry is a validator
 * rule reading `IMemberSession`, and the server answers it in the household's language. The
 * controls are offered and the refusal is rendered; a copy of the rule in the browser is a second
 * rule that must agree forever.
 *
 * What a move *does* get is prominence. `CALENDAR.md` §2: *"A moved entry is a change a family
 * notices. Somebody has already arranged a lift around Thursday."* That is why `EventRescheduled`
 * carries `From` as well as `To`, and why {@link buildMoves} exists at all.
 */

import {
    guidKey,
    isUnsetGuid,
    occurrenceTimeFor,
    type DateOnlyLike,
    type DateParts,
    type GuidLike,
    type OccurrenceTime,
    type TimeOnlyLike,
} from '../../calendarState';
import { toDateParts } from '../../calendarState';

/** One calendar entry as its own screen reads it. */
export interface EventDetailLike {
    /** The entry's id. */
    readonly id?: GuidLike;
    /** What it is called. */
    readonly title?: string;
    /** Anything else worth knowing, or empty. */
    readonly notes?: string;
    /** The day it lands on. */
    readonly on?: DateOnlyLike;
    /** When it starts, or the unset sentinel. */
    readonly startsAt?: TimeOnlyLike;
    /** When it ends, or the unset sentinel. */
    readonly endsAt?: TimeOnlyLike;
    /** What sort of thing it is. */
    readonly kind?: number;
    /** Where it happens, or empty. */
    readonly location?: string;
    /** Whose it is, or the unset sentinel for the household's. */
    readonly owner?: GuidLike;
    /** The `Weekdays` mask it comes back on. */
    readonly repeatsOn?: number;
    /** How many weeks apart it comes back. */
    readonly repeatsEvery?: number;
    /** The last day a repeat may land on, or the forever sentinel. */
    readonly repeatsUntil?: DateOnlyLike;
    /** Whether it has been called off. */
    readonly isCancelled?: boolean;
}

/** One move, as the change log records it. */
export interface ScheduleChangeLike {
    /** The move's own id. */
    readonly rescheduleId?: GuidLike;
    /** The day it left. */
    readonly from?: DateOnlyLike;
    /** The day it landed on. */
    readonly to?: DateOnlyLike;
}

/** The change log for one entry. */
export interface EventChangeLogLike {
    /** Every move, in the order the log recorded them. */
    readonly moves?: readonly ScheduleChangeLike[];
}

/** One move, resolved into what the view draws. */
export interface MoveView {
    /** The React key. */
    readonly key: string;
    /** The day it left. */
    readonly from: DateParts;
    /** The day it landed on. */
    readonly to: DateParts;
}

/** Everything the detail screen needs, decided. */
export interface EventDetailView {
    /** Whether the query has come back with a real entry. */
    readonly exists: boolean;
    /** What it is called. */
    readonly title: string;
    /** The day it is on. */
    readonly date: DateParts | undefined;
    /** When it is on, in the three shapes a screen draws. */
    readonly time: OccurrenceTime;
    /** What sort of thing it is. */
    readonly kind: number;
    /** Where, or empty. */
    readonly location: string;
    /** Anything else, or empty. */
    readonly notes: string;
    /** Whose it is. */
    readonly owner: GuidLike;
    /** The `Weekdays` mask. */
    readonly repeatsOn: number;
    /** The week interval. */
    readonly repeatsEvery: number;
    /** The end of the repeat, or the forever sentinel. */
    readonly repeatsUntil: DateOnlyLike;
    /** Whether it repeats at all. */
    readonly repeats: boolean;
    /** Whether it has been called off. */
    readonly isCancelled: boolean;
    /**
     * Whether the move and cancel controls are drawn.
     *
     * The one thing that hides them is the entry already being cancelled — because `Reschedule` and
     * `Cancel` are both rejected once it is, and there is no uncancel to offer instead. It is **not**
     * a permission check: who may change whose plans is the server's rule, and it answers in the
     * household's language.
     */
    readonly canChange: boolean;
}

/**
 * Reads the entry the URL named.
 *
 * An id that resolves to nothing is a real state and not an error: a bookmark outlives an entry,
 * and a cancelled one still resolves. `exists` is keyed on the id having come back set rather than
 * on the object being present, because a snapshot query's `defaultValue` is `{}` and would
 * otherwise read as a real, blank entry with no title.
 *
 * @param detail The entry, straight off `EventById`.
 * @returns Everything the screen draws.
 */
export const buildEventDetail = (detail: EventDetailLike | undefined): EventDetailView => {
    const repeatsOn = detail?.repeatsOn ?? 0;
    const repeatsEvery = detail?.repeatsEvery ?? 1;
    const isCancelled = detail?.isCancelled === true;

    return {
        exists: !isUnsetGuid(detail?.id),
        title: detail?.title ?? '',
        date: toDateParts(detail?.on),
        time: occurrenceTimeFor({
            // The entry itself carries no `isAllDay`: the read model stores the two times and the
            // occurrence expander derives the flag. Both times unset is what all day means here.
            isAllDay: isTimeUnset(detail?.startsAt) && isTimeUnset(detail?.endsAt),
            startsAt: detail?.startsAt,
            endsAt: detail?.endsAt,
        }),
        kind: detail?.kind ?? 0,
        location: detail?.location ?? '',
        notes: detail?.notes ?? '',
        owner: detail?.owner,
        repeatsOn,
        repeatsEvery,
        repeatsUntil: detail?.repeatsUntil,
        repeats: repeatsOn > 0 || repeatsEvery > 1,
        isCancelled,
        canChange: !isCancelled,
    };
};

/**
 * Whether a time field holds the unset sentinel.
 *
 * `TimeOfDay.NotSet` is `TimeOnly.MinValue`, midnight, so this is the one place a midnight check is
 * correct — `CalendarEventDetail` has no `isAllDay` of its own and the flag has to come from
 * somewhere. Everywhere a `CalendarOccurrence` is in hand, its own `isAllDay` is read instead, and
 * that is not interchangeable: only the occurrence expander can distinguish the two cases.
 */
const isTimeUnset = (value: TimeOnlyLike): boolean => {
    if (value === undefined) return true;
    if (typeof value === 'string') return /^0?0:00/.test(value);
    return value.hour === 0 && value.minute === 0;
};

/**
 * The moves worth showing.
 *
 * A move whose two ends did not both survive the wire is dropped rather than drawn half-empty:
 * "Moved from —" tells a household nothing it can act on, and the whole point of keeping `From` on
 * the event was that the old day is a fact a read surface can show.
 *
 * The log's own order is kept. It is the order the moves happened in, and reversing it here would
 * make the screen disagree with `RecentlyChanged` next door.
 *
 * @param log The change log, straight off `ChangesTo`.
 * @returns One view per readable move.
 */
export const buildMoves = (log: EventChangeLogLike | undefined): readonly MoveView[] =>
    (log?.moves ?? [])
        .map((move, index) => ({
            key: guidKey(move.rescheduleId) || `move-${index}`,
            from: toDateParts(move.from),
            to: toDateParts(move.to),
        }))
        .filter((move): move is MoveView => !!move.from && !!move.to);

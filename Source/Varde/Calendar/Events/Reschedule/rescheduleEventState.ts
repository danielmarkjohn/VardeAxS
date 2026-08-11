/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * What "move it" means, before anything is posted.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * A move keeps the entry's identity. `Reschedule.cs`: *"Thursday's dentist that slipped to the
 * following Tuesday is the same appointment on a different day, and re-entering it would leave the
 * calendar unable to tell that apart from having booked twice."* So this form never offers a title,
 * a kind, a place or an owner — those are not what a move is, and a field that edits them here would
 * be a second, quieter `Schedule`.
 *
 * The day and the two times travel together on one command, deliberately: *"A moved appointment
 * almost always moves to a different time as well — that is what 'the surgery rang' means."*
 *
 * ── What is deliberately NOT in here ─────────────────────────────────────────────────────────────
 *
 * **No validation rules.** `RescheduleValidator` owns all four and answers in the household's
 * language: the entry must not be cancelled, it must be the caller's own or the caller a parent, an
 * end must not precede its start, and an end needs a start. A copy in the browser is a second rule
 * that must agree forever, and only one of the two is translated.
 *
 * {@link canMove} and {@link isUnchanged} are the two things that look like rules and are not.
 * `canMove` keeps the submit control dead while there is no day, so `@cratis/arc`'s own generated
 * validator — whose message is hard-coded in English inside the package — can never be the thing a
 * Norwegian household reads. `isUnchanged` is an affordance of a different kind: see below.
 */

import {
    toIsoDate,
    unsetTime,
    type DateParts,
    type OccurrenceTime,
} from '../../calendarState';

/** The entry as this form needs to read it, structurally — `EventDetailView` satisfies it. */
export interface MovableLike {
    /** The day it currently sits on. */
    readonly date: DateParts | undefined;
    /** When it currently is, in the shape the detail screen already resolved. */
    readonly time: OccurrenceTime;
}

/** The move form, exactly as the controls hold it. */
export interface MoveDraft {
    /** The day it moves to, as `<input type='date'>` writes one. */
    readonly day: string;
    /** When it starts, as `<input type='time'>` writes one, or empty for all day. */
    readonly startsAt: string;
    /** When it ends, or empty. */
    readonly endsAt: string;
}

/** What the command is filled in with, in plain values a spec can assert on. */
export interface MoveValues {
    /** The day it moves to. */
    readonly on: string;
    /** When it now starts, or `undefined` for an all-day entry. */
    readonly startsAt: string | undefined;
    /** When it now ends, or `undefined`. */
    readonly endsAt: string | undefined;
}

/** A time as `<input type='time'>` writes one, from the two padded halves a clock label carries. */
const clockValue = (parts: { readonly hour: string; readonly minute: string }): string =>
    `${parts.hour}:${parts.minute}`;

/**
 * The form as it opens: the entry exactly where it already is.
 *
 * ⚠ Pre-filled rather than blank, and that is the whole reason this form is bearable. `CALENDAR.md`
 * names manual entry as *the* failure point of family calendars — *"the best commercial product in
 * this space wins on how little typing it demands"* — and a move is the case where almost nothing
 * has changed. The surgery rang and offered Tuesday at 15:00; the household should be changing two
 * fields, not re-entering an appointment they already own.
 *
 * A blank form would also be actively dangerous here, because `Reschedule` carries the times as well
 * as the day: submitting it with the time fields empty does not *leave the time alone*, it moves the
 * entry to all-day. Opening on the current values is what makes "just change the day" mean that.
 *
 * @param entry The entry as the detail screen resolved it.
 * @returns The form, standing on the entry's own day and time.
 */
export const moveDraftFrom = (entry: MovableLike): MoveDraft => ({
    day: entry.date ? toIsoDate(entry.date) : '',
    startsAt: entry.time.kind === 'all-day' ? '' : clockValue(entry.time.start),
    endsAt: entry.time.kind === 'range' ? clockValue(entry.time.end) : '',
});

/**
 * Whether the form can be sent.
 *
 * A day, and nothing else — every other rule is the server's. See the header: this is what keeps
 * `@cratis/arc`'s untranslated `notEmpty` message from ever reaching a household that reads Bokmål.
 *
 * @param draft The form.
 * @returns True when the submit control should be live.
 */
export const canMove = (draft: MoveDraft): boolean => draft.day.trim().length > 0;

/**
 * Whether the form still says exactly what the entry already says.
 *
 * Not a validation rule — the server would accept it perfectly happily, append an `EventRescheduled`
 * whose `From` and `To` are the same day, and the entry's own screen would then grow a "Moved from
 * Tuesday" line about a move that never happened. `CALENDAR.md` §2 is explicit that a move is *"a
 * change a family notices"*, and the change log is read on the Monday-morning tablet. Writing a
 * no-op into it is how that surface fills with noise until nobody reads it.
 *
 * Compared on the trimmed form values rather than on the entry, so "14:30" typed over "14:30" is
 * still nothing.
 *
 * @param draft The form as it stands.
 * @param opened The form as it opened.
 * @returns True when nothing has actually been changed.
 */
export const isUnchanged = (draft: MoveDraft, opened: MoveDraft): boolean =>
    draft.day.trim() === opened.day.trim() &&
    draft.startsAt.trim() === opened.startsAt.trim() &&
    draft.endsAt.trim() === opened.endsAt.trim();

/**
 * Turns the form into the values the command carries.
 *
 * The same rule about absence that `toScheduleValues` states, and it has to be the same rule: an
 * entry moved to no time is an all-day entry, so both times are dropped rather than sent as
 * `00:00`, and an end with no start is dropped with it — an entry that finishes without starting is
 * not a thing, and the server refuses it anyway.
 *
 * `undefined` here means "send the midnight sentinel". The command's properties are not nullable,
 * because no event property in this module is.
 *
 * @param draft The form.
 * @returns The values to set on the command.
 */
export const toMoveValues = (draft: MoveDraft): MoveValues => {
    const startsAt = draft.startsAt.trim();
    const endsAt = draft.endsAt.trim();
    const hasStart = startsAt.length > 0;

    return {
        on: draft.day,
        startsAt: hasStart ? startsAt : undefined,
        endsAt: hasStart && endsAt.length > 0 ? endsAt : undefined,
    };
};

/** The wire spelling of "no clock time", re-exported so the sheet reads it from its own module. */
export { unsetTime };

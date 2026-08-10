/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * What the "put it on the calendar" form means, before anything is posted.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * One command, one screen, recurrence included. `CALENDAR.md`'s headline UX claim is that making
 * *"svømming hver tirsdag"* two round trips through two screens *"is exactly the tax the research
 * names as the reason family calendars get abandoned"* — so the repeat is part of this form and not
 * a second visit to `Recur`.
 *
 * ── What is deliberately NOT in here ─────────────────────────────────────────────────────────────
 *
 * **No validation rules.** The server owns every one of them and answers in the household's
 * language: whether a child may schedule against somebody else's name, whether an end date can
 * precede the day, whether a title is acceptable. A copy in the browser is a second rule that must
 * agree forever, and only one of the two is translated.
 *
 * {@link canSubmit} is the one thing that looks like a rule and is not. `ScheduleValidator` in the
 * generated proxy carries `title.notEmpty()`, and `Command.execute()` runs the generated validators
 * **before** the HTTP call — returning a message hard-coded in English inside `@cratis/arc`
 * (`'title' must not be empty.`) which the localized server message never gets to replace. Keeping
 * the submit control disabled while the title is blank means that rule can never fire, so every
 * refusal a person actually reads comes from the server. It is an input affordance; the maximum
 * lengths below are the same thing, and belong on the inputs' own `maxLength` attributes.
 */

// The generated enum rather than the mirror `Components/WeekdayToggle` exports, and the reason is
// mechanical rather than stylistic: this module is specified under `for_scheduleEventState/`, and a
// VALUE import from the `Components` barrel drags the whole design system — and PrimeReact behind
// it — into a Node test process that cannot resolve it. A type-only import from the barrel is fine
// and several state modules use one; a value import is not. The two declarations carry identical
// numbers because both mirror `Varde.Chores.Weekdays`, which is the wire format.
import { Weekdays } from '../../../Chores/Weekdays';
import { eventKindValueFor, type EventKindKey } from '../../calendarState';

/** The longest title the server accepts. Put it on the input, so the client rule cannot fire. */
export const titleMaxLength = 80;

/** The longest place the server accepts. */
export const locationMaxLength = 200;

/** The longest note the server accepts. */
export const notesMaxLength = 1000;

/**
 * The day a recurrence with no end carries.
 *
 * `RecurrenceUntil.Forever` is `DateOnly.MaxValue`, chosen over a null so no event property is ever
 * nullable — see `Recurrence.cs`. Sending it explicitly rather than omitting the field says what is
 * meant on the wire instead of relying on the server's null handling to mean the same thing.
 */
export const foreverDate = '9999-12-31';

/**
 * The time an entry with no clock time carries.
 *
 * `TimeOfDay.NotSet` is `TimeOnly.MinValue` — midnight — rather than a null, so no event property is
 * ever nullable (`TimeOfDay.cs`). The backend derives `isAllDay` from both times being this, which
 * is what {@link toScheduleValues} returning `undefined` means: the caller sends the sentinel.
 *
 * The cost is stated openly in `CALENDAR.md` §1 and inherited here: an entry that genuinely starts
 * at midnight cannot be expressed, and both alternatives — a nullable on an event, or a second
 * boolean beside the time that can disagree with it — are worse.
 */
export const unsetTime = '00:00:00';

/** How often an entry comes back. */
export type RepeatChoice =
    /** Not at all. */
    | 'never'
    /** Every week. */
    | 'everyWeek'
    /** Every second week. */
    | 'everyOtherWeek';

/** Whose an entry is going to be. */
export type OwnerChoice =
    /** The household's — the unset owner, which every member sees. */
    | 'household'
    /** The signed-in member's. */
    | 'mine';

/** The form, exactly as the controls hold it. */
export interface ScheduleDraft {
    /** What it is called. */
    readonly title: string;
    /** What sort of thing it is, or `'none'` when nothing has been chosen. */
    readonly kind: EventKindKey | 'none';
    /** The day, as `<input type='date'>` writes one. */
    readonly day: string;
    /** When it starts, as `<input type='time'>` writes one, or empty for all day. */
    readonly startsAt: string;
    /** When it ends, or empty. */
    readonly endsAt: string;
    /** Where it happens, or empty. */
    readonly location: string;
    /** Anything else, or empty. */
    readonly notes: string;
    /** Whose it is. */
    readonly owner: OwnerChoice;
    /** How often it comes back. */
    readonly repeat: RepeatChoice;
    /** Which days it comes back on, as a `Weekdays` mask. */
    readonly repeatDays: number;
    /** The last day a repeat may land on, or empty for no end. */
    readonly repeatUntil: string;
}

/** What the command is filled in with, in plain values a spec can assert on. */
export interface ScheduleValues {
    /** The title, trimmed. */
    readonly title: string;
    /** The `EventKind` enum value. */
    readonly kind: number;
    /** The day. */
    readonly on: string;
    /** When it starts, or `undefined` for an all-day entry. */
    readonly startsAt: string | undefined;
    /** When it ends, or `undefined`. */
    readonly endsAt: string | undefined;
    /** Where, trimmed. */
    readonly location: string;
    /** Anything else, trimmed. */
    readonly notes: string;
    /** Whether it goes on the household's calendar rather than a member's. */
    readonly forHousehold: boolean;
    /** The week interval. One means every week, and one with no days means no repeat at all. */
    readonly repeatsEvery: number;
    /** The `Weekdays` mask. */
    readonly repeatsOn: number;
    /** The last day a repeat may land on, or the forever sentinel. */
    readonly repeatsUntil: string;
}

/** A blank form, with the day pre-filled. */
export const emptyDraft = (day: string): ScheduleDraft => ({
    title: '',
    kind: 'none',
    day,
    startsAt: '',
    endsAt: '',
    location: '',
    notes: '',
    owner: 'household',
    repeat: 'never',
    repeatDays: Weekdays.none,
    repeatUntil: '',
});

/**
 * Whether the form can be sent.
 *
 * A title and a day, and nothing else — every other rule is the server's. See the header: this is
 * what keeps `@cratis/arc`'s untranslated `notEmpty` message from ever reaching a household that
 * reads Norwegian.
 *
 * @param draft The form.
 * @returns True when the submit control should be live.
 */
export const canSubmit = (draft: ScheduleDraft): boolean =>
    draft.title.trim().length > 0 && draft.day.trim().length > 0;

/** How many weeks apart each repeat choice is. */
const intervalFor = (repeat: RepeatChoice): number => (repeat === 'everyOtherWeek' ? 2 : 1);

/**
 * Turns the form into the values the command carries.
 *
 * Three decisions live here, all of them about how an *absence* is expressed on the wire:
 *
 * **No start time means all day.** Both times are dropped rather than sent as `00:00`, because the
 * unset `TimeOnly` is exactly `00:00` and the read model's `isAllDay` is what the backend derives
 * from their absence. An end with no start is dropped with it — an entry that finishes without
 * starting is not a thing.
 *
 * **No repeat is `Weekdays.none` with an interval of one.** That pairing is the wire convention for
 * "off", stated in `CALENDAR.md` §2 for `Recur` and true of `Schedule` for the same reason: the
 * recurrence is a test rather than a generator, and a mask of nothing tests false on every day.
 *
 * **No end date is the forever sentinel**, never a blank. See {@link foreverDate}.
 *
 * @param draft The form.
 * @returns The values to set on the command.
 */
export const toScheduleValues = (draft: ScheduleDraft): ScheduleValues => {
    const startsAt = draft.startsAt.trim();
    const endsAt = draft.endsAt.trim();
    const hasStart = startsAt.length > 0;
    const repeats = draft.repeat !== 'never';

    return {
        title: draft.title.trim(),
        kind: draft.kind === 'none' ? 0 : eventKindValueFor(draft.kind),
        on: draft.day,
        startsAt: hasStart ? startsAt : undefined,
        endsAt: hasStart && endsAt.length > 0 ? endsAt : undefined,
        location: draft.location.trim(),
        notes: draft.notes.trim(),
        forHousehold: draft.owner === 'household',
        repeatsEvery: repeats ? intervalFor(draft.repeat) : 1,
        repeatsOn: repeats ? draft.repeatDays : Weekdays.none,
        repeatsUntil:
            repeats && draft.repeatUntil.trim().length > 0 ? draft.repeatUntil : foreverDate,
    };
};

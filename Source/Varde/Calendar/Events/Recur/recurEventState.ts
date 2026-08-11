/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * What "does it come back" means, before anything is posted.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ **A recurrence is a test, never a generator.** `CALENDAR.md` §4 is the load-bearing paragraph
 * for this whole file: a repeating entry is one stream and one row, and the fifty-two Tuesdays it
 * lands on are computed at the query edge by `Occurrences.Between` over a window the caller has
 * already bounded. Nothing here may start producing occurrences, and nothing here may start counting
 * them — *"editing a series is one event on one stream, and the answer changes on the very next
 * read"*. The class of defect that buys off is named in the design doc: shipping calendars where
 * editing the third occurrence silently rewrites the fourth.
 *
 * So this form states a rule, in three parts, and posts them together. `Recur` *"replaces the whole
 * recurrence at once, never a delta"* — a partial update of a rule whose three parts interact is a
 * state nobody can reason about — which means the form must always open holding the whole current
 * rule, not an empty shape it will merge server-side. There is no merge.
 *
 * ── The mask is a number, and that is not a style choice ─────────────────────────────────────────
 *
 * `RepeatDays` travels as an `int` concept rather than a `[Flags]` enum, because Chronicle's enum
 * converter reads a value back only if it is a *declared member*: Tuesday|Thursday is `10`, which
 * nobody declared, so it appends without complaint and then throws on the way out, taking the whole
 * projection with it. `slice.md` invariant 6 has the measurement. The mask is a plain `number`
 * everywhere below for that reason, and `Weekdays` is only ever read for its named bits.
 *
 * ── What is deliberately NOT in here ─────────────────────────────────────────────────────────────
 *
 * **No validation rules.** `RecurValidator` owns all three — not cancelled, own entry or a parent,
 * and an end date not before the entry's own day — and answers in the household's language.
 */

// The generated enum rather than the `Components` barrel's mirror of it, and the reason is
// mechanical: this module is specified under `for_recurEventState/`, and a VALUE import from the
// barrel drags the design system — and PrimeReact behind it — into a Node test process that cannot
// resolve it, which makes every spec file here fail to LOAD rather than fail an assertion.
import { Weekdays } from '../../../Chores/Weekdays';
import { foreverDate, isForever, toDateParts, type DateOnlyLike } from '../../calendarState';

/** How often an entry comes back. */
export type RepeatChoice =
    /** Not at all. */
    | 'never'
    /** Every week. */
    | 'everyWeek'
    /** Every second week. */
    | 'everyOtherWeek'
    /** Every *n* weeks, for an interval this form did not offer. See {@link repeatChoiceFor}. */
    | 'everyNWeeks';

/** The entry's current rule, structurally — `EventDetailView` satisfies it. */
export interface RepeatingLike {
    /** The `Weekdays` mask it comes back on. */
    readonly repeatsOn: number;
    /** How many weeks apart it comes back. */
    readonly repeatsEvery: number;
    /** The last day a repeat may land on, or the forever sentinel. */
    readonly repeatsUntil: DateOnlyLike;
}

/** The recurrence form, exactly as the controls hold it. */
export interface RepeatDraft {
    /** How often it comes back. */
    readonly repeat: RepeatChoice;
    /** The interval in weeks the choice stands for, kept so an unusual one survives a visit. */
    readonly everyWeeks: number;
    /** Which days it comes back on, as a `Weekdays` mask. */
    readonly repeatDays: number;
    /** The last day a repeat may land on, as `<input type='date'>` writes one, or empty for none. */
    readonly repeatUntil: string;
}

/** What the command is filled in with, in plain values a spec can assert on. */
export interface RepeatValues {
    /** The `Weekdays` mask. */
    readonly repeatsOn: number;
    /** The week interval. One with no days is what turns a repeat off. */
    readonly repeatsEvery: number;
    /** The last day a repeat may land on, or the forever sentinel. */
    readonly repeatsUntil: string;
}

/** The interval each named choice stands for. */
const intervalFor = (repeat: RepeatChoice, everyWeeks: number): number => {
    switch (repeat) {
        case 'never':
        case 'everyWeek':
            return 1;
        case 'everyOtherWeek':
            return 2;
        case 'everyNWeeks':
            return Math.max(1, Math.trunc(everyWeeks));
    }
};

/**
 * Which of the named choices an entry's current interval is.
 *
 * ⚠ The fourth case is the interesting one. The two forms that can write a recurrence — the schedule
 * sheet and this one — offer every week and every other week only, so an interval of three cannot
 * arise from the application. It can still arrive: the model supports any interval up to 52
 * (`WeekInterval`), the iCalendar export writes it faithfully, and a household's data outlives the
 * form that produced it.
 *
 * Folding such an entry into "every other week" would be a **silent rewrite of a rule nobody asked
 * to change** — the household opens the form to add a Thursday, and the fortnightly rule quietly
 * becomes weekly on save. So the interval is carried through the draft untouched and the choice
 * reports itself honestly as `everyNWeeks`, which the view offers as a fourth option only when the
 * entry already carries one. Nobody is ever asked to invent an interval, and nobody's is discarded.
 *
 * An interval of one with no days is not a repeat at all: that pairing is the wire convention for
 * "off", stated in `CALENDAR.md` §2 and shared with `Schedule`.
 *
 * @param entry The entry's current rule.
 * @returns Which choice describes it.
 */
export const repeatChoiceFor = (entry: RepeatingLike): RepeatChoice => {
    const everyWeeks = Math.max(1, Math.trunc(entry.repeatsEvery || 1));
    const hasDays = entry.repeatsOn > 0;

    if (!hasDays && everyWeeks <= 1) return 'never';
    if (everyWeeks <= 1) return 'everyWeek';
    if (everyWeeks === 2) return 'everyOtherWeek';
    return 'everyNWeeks';
};

/**
 * The form as it opens: the entry's whole current rule.
 *
 * It has to be the whole rule rather than a blank form, because `Recur` replaces rather than merges.
 * A form that opened empty and posted itself would read as "leave the days alone and just set an end
 * date" and would in fact clear the days.
 *
 * The forever sentinel comes back as an empty end date. A household does not think of a swimming
 * lesson as running until the year ten thousand, and showing them `9999-12-31` in a date box invites
 * them to "correct" it.
 *
 * @param entry The entry's current rule.
 * @returns The form, holding what the entry already says.
 */
export const repeatDraftFrom = (entry: RepeatingLike): RepeatDraft => {
    const repeat = repeatChoiceFor(entry);
    const until = toDateParts(entry.repeatsUntil);

    return {
        repeat,
        everyWeeks: Math.max(1, Math.trunc(entry.repeatsEvery || 1)),
        repeatDays: entry.repeatsOn > 0 ? entry.repeatsOn : Weekdays.none,
        repeatUntil:
            isForever(entry.repeatsUntil) || !until
                ? ''
                : `${until.year.toString().padStart(4, '0')}-${until.month
                      .toString()
                      .padStart(2, '0')}-${until.day.toString().padStart(2, '0')}`,
    };
};

/**
 * Whether the form still says exactly what the entry already says.
 *
 * A no-op `Recur` is cheaper than a no-op `Reschedule` — it appends an `EventRecurrenceSet` that
 * changes nothing and no surface grows a line about it — but it is still an event on the entry's
 * stream saying a decision was made when none was. The stream is the household's record of what has
 * happened to this entry, and it stays readable by not carrying entries that mean nothing.
 *
 * @param draft The form as it stands.
 * @param opened The form as it opened.
 * @returns True when nothing has actually been changed.
 */
export const isUnchanged = (draft: RepeatDraft, opened: RepeatDraft): boolean => {
    const left = toRepeatValues(draft);
    const right = toRepeatValues(opened);

    return (
        left.repeatsOn === right.repeatsOn &&
        left.repeatsEvery === right.repeatsEvery &&
        left.repeatsUntil === right.repeatsUntil
    );
};

/**
 * Turns the form into the values the command carries.
 *
 * Two decisions, both about how an *absence* is stated on the wire:
 *
 * **Turning a repeat off is `Weekdays.none` with an interval of one.** That pairing is the only way
 * to stop one, and it is deliberately the same command rather than a second verb — `Recur.cs` says
 * so, and the recurrence being a bit test is why it works: a mask of nothing tests false on every
 * day, so the entry falls back to its own single day.
 *
 * **No end date is the forever sentinel**, never a blank. `RecurrenceUntil.Forever` is
 * `DateOnly.MaxValue`, chosen over a null so no event property is ever nullable.
 *
 * ⚠ The end date is sent even when the repeat is off, and it is sent as the sentinel. Leaving a real
 * date on a rule that no longer repeats would leave the entry carrying an end for a repeat that does
 * not exist — harmless today, because `Recurrence.OccursOn` never reaches the end date when the mask
 * is empty, and exactly the kind of inconsistent stored state that stops being harmless the moment
 * somebody writes a surface that reads the three fields separately.
 *
 * @param draft The form.
 * @returns The values to set on the command.
 */
export const toRepeatValues = (draft: RepeatDraft): RepeatValues => {
    const repeats = draft.repeat !== 'never';
    const until = draft.repeatUntil.trim();

    return {
        repeatsOn: repeats ? draft.repeatDays : Weekdays.none,
        repeatsEvery: repeats ? intervalFor(draft.repeat, draft.everyWeeks) : 1,
        repeatsUntil: repeats && until.length > 0 ? until : foreverDate,
    };
};

import { useEffect, useState } from 'react';

import { DateOnly, Guid } from '@cratis/fundamentals';
import {
    Button,
    Field,
    Select,
    Sheet,
    TextInput,
    WeekdayToggle,
    errorText,
    helperText,
} from 'Components';
import strings, { format } from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { Recur } from './Recur';
import {
    isUnchanged,
    repeatDraftFrom,
    toRepeatValues,
    type RepeatChoice,
    type RepeatDraft,
    type RepeatingLike,
} from './recurEventState';

/** Props for {@link RecurEventSheet}. */
export interface RecurEventSheetProps {
    /** Whether the sheet is open. */
    readonly open: boolean;
    /** The entry whose repeat is changing. */
    readonly calendarEvent: Guid;
    /** The rule as it stands, which is what the form opens on. */
    readonly entry: RepeatingLike;
    /** Closes the sheet without changing anything. */
    readonly onClose: () => void;
    /** Called once the server has accepted the new rule. */
    readonly onRecurred: () => void;
}

/**
 * Changing when an entry comes back.
 *
 * ⚠ **Nothing here materialises an occurrence, and nothing here may start to.** `CALENDAR.md` §4:
 * a recurrence is *a test, never a generator*. The form states three fields — a day mask, a week
 * interval and an end date — and the fifty-two Tuesdays they imply are computed at the query edge by
 * `Occurrences.Between` over a window the caller has already bounded. There is no occurrence list to
 * preview here, no count to show, and no "regenerate" to offer, because none of those things exist.
 * Editing the rule is one event on one stream and the answer changes on the very next read.
 *
 * ⚠ **The form posts the whole rule, every time.** `Recur` replaces rather than merges, so the sheet
 * opens holding the entry's current pattern in full — see `repeatDraftFrom`. A form that opened
 * empty would read as "just set an end date" and would in fact clear the days.
 *
 * The weekday picker is `WeekdayToggle`, the same control the chore schedule and the schedule sheet
 * use. `HomeWeekdaysField` wraps that same component for `CommandForm`, which draws its own dialog
 * chrome and is the wrong shape inside a `Sheet` — so this reaches for the primitive underneath
 * rather than growing a second weekday picker.
 *
 * A sheet on the entry's own screen, per D13: this module has no parent screen, because changing
 * your own entry is open to Child, Parent and Administrator and the server refuses what it should.
 */
export const RecurEventSheet = ({
    open,
    calendarEvent,
    entry,
    onClose,
    onRecurred,
}: RecurEventSheetProps) => {
    const copy = strings.calendar.recur;
    const [recur] = Recur.use();

    const [opened, setOpened] = useState<RepeatDraft>(() => repeatDraftFrom(entry));
    const [draft, setDraft] = useState<RepeatDraft>(() => repeatDraftFrom(entry));
    const [problems, setProblems] = useState<readonly string[]>([]);
    const [busy, setBusy] = useState(false);

    // Re-read on every opening: the sheet stays mounted between openings and the rule may have moved
    // since. `opened` is held beside the live draft so "has anything changed" is measured against the
    // rule this form was opened on.
    useEffect(() => {
        if (!open) return;
        const fresh = repeatDraftFrom(entry);
        setOpened(fresh);
        setDraft(fresh);
        setProblems([]);
        setBusy(false);
    }, [open, entry]);

    const set = <TKey extends keyof RepeatDraft>(key: TKey, value: RepeatDraft[TKey]) =>
        setDraft(current => ({ ...current, [key]: value }));

    const settled = isUnchanged(draft, opened);
    const repeats = draft.repeat !== 'never';

    const submit = async () => {
        setBusy(true);
        setProblems([]);

        const values = toRepeatValues(draft);

        recur.calendarEvent = calendarEvent;
        recur.repeatsOn = values.repeatsOn;
        recur.repeatsEvery = values.repeatsEvery;
        recur.repeatsUntil = DateOnly.parse(values.repeatsUntil);

        const result = await recur.execute();
        setBusy(false);

        if (!result.isSuccess) {
            setProblems(
                commandProblemsOrFallback(
                    result.validationResults.map(rejection => rejection.message),
                    result.exceptionMessages,
                    copy.refused
                )
            );
            return;
        }

        onRecurred();
    };

    /*
     * The fourth option exists only when the entry already carries an interval the other three
     * cannot say. Neither form in this application can produce one — both offer every week and every
     * other week — but the model allows any interval up to 52 and a household's data outlives the
     * form that wrote it. Offering it keeps the select honest about what the entry says; withholding
     * it from every other entry keeps nobody being asked to invent an interval.
     */
    const repeatOptions: { value: RepeatChoice; label: string }[] = [
        { value: 'never', label: strings.calendar.repeat.never },
        { value: 'everyWeek', label: strings.calendar.repeat.everyWeek },
        { value: 'everyOtherWeek', label: strings.calendar.repeat.everyOtherWeek },
        ...(opened.repeat === 'everyNWeeks'
            ? [
                  {
                      value: 'everyNWeeks' as const,
                      label: format(strings.calendar.repeat.everyNWeeks, {
                          weeks: opened.everyWeeks,
                      }),
                  },
              ]
            : []),
    ];

    return (
        <Sheet
            open={open}
            onClose={onClose}
            title={copy.title}
            footer={
                <div className='flex items-center justify-end gap-3'>
                    <Button variant='ghost' size='lg' onClick={onClose}>
                        {strings.common.close}
                    </Button>
                    <Button
                        variant='primary'
                        size='child'
                        iconLeft='repeat'
                        disabled={settled}
                        loading={busy}
                        onClick={() => void submit()}
                    >
                        {busy ? copy.saving : copy.save}
                    </Button>
                </div>
            }
        >
            <div className='flex flex-col gap-5'>
                <p className={helperText}>{copy.hint}</p>

                <Field label={copy.repeat}>
                    {({ id }) => (
                        <Select
                            id={id}
                            size='lg'
                            value={draft.repeat}
                            options={repeatOptions}
                            ariaLabel={copy.repeat}
                            onChange={value => set('repeat', value)}
                        />
                    )}
                </Field>

                {repeats ? (
                    <>
                        <Field label={copy.repeatDays}>
                            {() => (
                                <WeekdayToggle
                                    value={draft.repeatDays}
                                    ariaLabel={copy.repeatDays}
                                    onChange={value => set('repeatDays', value)}
                                />
                            )}
                        </Field>

                        <Field label={copy.until}>
                            {({ id }) => (
                                <TextInput
                                    id={id}
                                    size='lg'
                                    type='date'
                                    value={draft.repeatUntil}
                                    onChange={event => set('repeatUntil', event.target.value)}
                                />
                            )}
                        </Field>
                    </>
                ) : (
                    // Turning a repeat off is not deleting anything: the entry keeps its own day, and
                    // saying so is what stops "just once" reading as "take it off the calendar".
                    <p className={helperText}>{copy.offHint}</p>
                )}

                {settled && <p className={helperText}>{copy.unchanged}</p>}

                {problems.length > 0 && (
                    <div role='alert' className='flex flex-col gap-1'>
                        {problems.map(problem => (
                            <p key={problem} className={errorText}>
                                {problem}
                            </p>
                        ))}
                    </div>
                )}
            </div>
        </Sheet>
    );
};

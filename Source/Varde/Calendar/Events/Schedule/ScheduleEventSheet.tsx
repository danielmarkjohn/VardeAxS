import { useEffect, useState } from 'react';

import { DateOnly, Guid, TimeOnly } from '@cratis/fundamentals';
import {
    Button,
    DraftNotice,
    Field,
    Select,
    Sheet,
    TextInput,
    WeekdayToggle,
    draftLaidOver,
    errorText,
    helperText,
    useFormDraft,
} from 'Components';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { choosableEventKinds } from '../../calendarState';
import { eventKindText } from '../../calendarText';
import { Schedule } from './Schedule';
import {
    canSubmit,
    emptyDraft,
    locationMaxLength,
    notesMaxLength,
    titleMaxLength,
    toScheduleValues,
    unsetTime,
    type OwnerChoice,
    type RepeatChoice,
    type ScheduleDraft,
} from './scheduleEventState';

/** Props for {@link ScheduleEventSheet}. */
export interface ScheduleEventSheetProps {
    /** Whether the sheet is open. */
    readonly open: boolean;
    /** The day to pre-fill, as `<input type='date'>` writes one. */
    readonly day: string;
    /** The signed-in member, who owns anything scheduled as "mine". */
    readonly memberId: Guid;
    /** Closes the sheet without scheduling anything. */
    readonly onClose: () => void;
    /** Called once the server has accepted the entry. */
    readonly onScheduled: () => void;
}

/**
 * Putting something on the family calendar.
 *
 * A sheet on the week rather than a screen under `/parent`, and that placement is decision, not
 * layout. `CALENDAR.md` §2: scheduling is `Child, Parent, Administrator` because *"a ten-year-old
 * writing down her own football training is the shared calendar working"*. Ownership is a validator
 * rule reading `IMemberSession` on the server — a child may schedule her own entries and not her
 * sister's — so this form offers both choices and renders whatever the server says back. It does
 * not decide who may do what, and must not learn to.
 *
 * The recurrence is here rather than behind a second visit to `Recur`, for the reason the design
 * doc puts at the top of the module: making "svømming hver tirsdag" two round trips through two
 * screens is the tax that gets family calendars abandoned.
 *
 * The fields are hand-authored — `Field` plus the primitives — rather than `CommandForm`'s bound
 * fields, because those draw their own dialog chrome and this already lives inside a `Sheet`.
 * Native `date` and `time` inputs are deliberate: a tablet gives them a real picker, and a
 * hand-rolled grid is one more control that can be wrong about a month boundary.
 */
export const ScheduleEventSheet = ({
    open,
    day,
    memberId,
    onClose,
    onScheduled,
}: ScheduleEventSheetProps) => {
    const copy = strings.calendar.schedule;
    const [schedule] = Schedule.use();

    /*
     * ⚠ `day` is excluded, and that is the older decision winning rather than an oversight. The
     * sheet is reopened by tapping a column, and the comment below has always said that reopening on
     * a different column must start from that column's day. A restored draft may bring back
     * everything a parent typed; the day is the one thing they answered by tapping, and the tap they
     * just made is the current answer.
     */
    const kept = useFormDraft({
        form: 'calendar.scheduleEvent',
        memberId: memberId.toString(),
        initial: emptyDraft(day),
        exclude: ['day'],
    });

    const [draft, setDraft] = useState<ScheduleDraft>(() => emptyDraft(day));
    const [restored, setRestored] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);
    const [busy, setBusy] = useState(false);

    /**
     * Whether the draft in state is the one this opening should be working on.
     *
     * ⚠ Load-bearing, and the bug it prevents is invisible without it. Both effects below run in
     * the same commit as the one that opens the sheet, and the second one sees the state the first
     * has only just *scheduled* — so it would write the empty form over the restored draft, which
     * `remember` reads as "nothing typed" and answers by deleting the key. The next render puts it
     * back, so nothing is lost; what is lost is the timestamp, and a draft whose age resets every
     * time somebody opens the sheet never expires.
     */
    const [hydrated, setHydrated] = useState(false);

    // Reopening on a different column must start from that column's day, not from the last one —
    // and on whatever was half-written when the tablet signed itself out, if that is still wanted.
    // The sheet stays mounted between openings, so this is a fresh read rather than the mount-time
    // one: another tab, or a save on this one, may have moved it since.
    useEffect(() => {
        if (!open) {
            setHydrated(false);
            return;
        }
        const held = kept.recall();
        setDraft(draftLaidOver(emptyDraft(day), held));
        setRestored(held !== undefined);
        setProblems([]);
        setBusy(false);
        setHydrated(true);
    }, [open, day, kept]);

    useEffect(() => {
        if (!open || !hydrated) return;
        kept.remember(draft);
    }, [open, hydrated, draft, kept]);

    const set = <TKey extends keyof ScheduleDraft>(key: TKey, value: ScheduleDraft[TKey]) =>
        setDraft(current => ({ ...current, [key]: value }));

    const startOver = () => {
        setDraft(emptyDraft(day));
        setRestored(false);
        kept.forget();
    };

    // A dismissal is an answer, and the answer was no. Only an interruption keeps the draft.
    const dismiss = () => {
        kept.forget();
        setRestored(false);
        onClose();
    };

    const submit = async () => {
        setBusy(true);
        setProblems([]);

        const values = toScheduleValues(draft);

        schedule.title = values.title;
        schedule.kind = values.kind;
        schedule.on = DateOnly.parse(values.on);
        // `undefined` from the state module means "no clock time", and the wire spelling of that is
        // the midnight sentinel — see `unsetTime`. The command property is not nullable, because no
        // event property in this module is.
        schedule.startsAt = TimeOnly.parse(values.startsAt ?? unsetTime);
        schedule.endsAt = TimeOnly.parse(values.endsAt ?? unsetTime);
        schedule.location = values.location;
        schedule.notes = values.notes;
        schedule.owner = values.forHousehold ? Guid.empty : memberId;
        schedule.repeatsEvery = values.repeatsEvery;
        schedule.repeatsOn = values.repeatsOn;
        schedule.repeatsUntil = DateOnly.parse(values.repeatsUntil);

        const result = await schedule.execute();
        setBusy(false);

        if (!result.isSuccess) {
            // Never rewritten, never classified, never translated — the server already answered in
            // the household's language, and a control that stops and says nothing is the worst of
            // the three outcomes available.
            setProblems(
                commandProblemsOrFallback(
                    result.validationResults.map(rejection => rejection.message),
                    result.exceptionMessages,
                    copy.refused
                )
            );
            return;
        }

        // It is on the calendar now, so the draft is a duplicate rather than a rescue.
        kept.forget();
        setDraft(emptyDraft(day));
        setRestored(false);
        onScheduled();
    };

    const repeatOptions: { value: RepeatChoice; label: string }[] = [
        { value: 'never', label: strings.calendar.repeat.never },
        { value: 'everyWeek', label: strings.calendar.repeat.everyWeek },
        { value: 'everyOtherWeek', label: strings.calendar.repeat.everyOtherWeek },
    ];

    const ownerOptions: { value: OwnerChoice; label: string }[] = [
        { value: 'household', label: copy.wholeHouse },
        { value: 'mine', label: copy.mine },
    ];

    const kindOptions: { value: ScheduleDraft['kind']; label: string }[] =
        choosableEventKinds.map(kind => ({
            value: kind,
            label: eventKindText(kind),
        }));

    return (
        <Sheet
            open={open}
            onClose={dismiss}
            title={copy.title}
            footer={
                <div className='flex items-center justify-end gap-3'>
                    <Button variant='ghost' size='lg' onClick={dismiss}>
                        {strings.common.close}
                    </Button>
                    <Button
                        variant='primary'
                        size='child'
                        iconLeft='plus'
                        disabled={!canSubmit(draft)}
                        loading={busy}
                        onClick={() => void submit()}
                    >
                        {busy ? copy.saving : copy.save}
                    </Button>
                </div>
            }
        >
            <div className='flex flex-col gap-5'>
                {restored && <DraftNotice onStartOver={startOver} />}

                <Field label={copy.eventTitle} required>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            size='lg'
                            value={draft.title}
                            maxLength={titleMaxLength}
                            placeholder={copy.titlePlaceholder}
                            onChange={event => set('title', event.target.value)}
                        />
                    )}
                </Field>

                <Field label={copy.kind} required>
                    {({ id }) => (
                        <Select
                            id={id}
                            size='lg'
                            value={draft.kind}
                            options={kindOptions}
                            placeholder={copy.chooseKind}
                            ariaLabel={copy.kind}
                            onChange={value => set('kind', value)}
                        />
                    )}
                </Field>

                <Field label={copy.day} required>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            size='lg'
                            type='date'
                            value={draft.day}
                            onChange={event => set('day', event.target.value)}
                        />
                    )}
                </Field>

                <div className='flex flex-col gap-1'>
                    <div className='grid grid-cols-2 gap-3'>
                        <Field label={copy.startsAt}>
                            {({ id }) => (
                                <TextInput
                                    id={id}
                                    size='lg'
                                    type='time'
                                    value={draft.startsAt}
                                    onChange={event => set('startsAt', event.target.value)}
                                />
                            )}
                        </Field>
                        <Field label={copy.endsAt}>
                            {({ id }) => (
                                <TextInput
                                    id={id}
                                    size='lg'
                                    type='time'
                                    value={draft.endsAt}
                                    onChange={event => set('endsAt', event.target.value)}
                                />
                            )}
                        </Field>
                    </div>
                    <p className={helperText}>{copy.noTime}</p>
                </div>

                <Field label={copy.whose}>
                    {({ id }) => (
                        <Select
                            id={id}
                            size='lg'
                            value={draft.owner}
                            options={ownerOptions}
                            ariaLabel={copy.whose}
                            onChange={value => set('owner', value)}
                        />
                    )}
                </Field>

                <Field label={copy.where}>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            size='lg'
                            value={draft.location}
                            maxLength={locationMaxLength}
                            placeholder={copy.wherePlaceholder}
                            onChange={event => set('location', event.target.value)}
                        />
                    )}
                </Field>

                <Field label={copy.notes}>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            size='lg'
                            value={draft.notes}
                            maxLength={notesMaxLength}
                            onChange={event => set('notes', event.target.value)}
                        />
                    )}
                </Field>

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

                {draft.repeat !== 'never' && (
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
            </div>
        </Sheet>
    );
};

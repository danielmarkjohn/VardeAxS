import { useEffect, useState } from 'react';

import { DateOnly, Guid, TimeOnly } from '@cratis/fundamentals';
import { Button, Field, Sheet, TextInput, errorText, helperText } from 'Components';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { Reschedule } from './Reschedule';
import {
    canMove,
    isUnchanged,
    moveDraftFrom,
    toMoveValues,
    unsetTime,
    type MoveDraft,
    type MovableLike,
} from './rescheduleEventState';

/** Props for {@link RescheduleEventSheet}. */
export interface RescheduleEventSheetProps {
    /** Whether the sheet is open. */
    readonly open: boolean;
    /** The entry being moved. */
    readonly calendarEvent: Guid;
    /** Where it stands now, which is what the form opens on. */
    readonly entry: MovableLike;
    /** Closes the sheet without moving anything. */
    readonly onClose: () => void;
    /** Called once the server has accepted the move. */
    readonly onMoved: () => void;
}

/**
 * Moving an entry to another day, or another time.
 *
 * A sheet on the entry's own screen rather than a screen of its own, matching `ScheduleEventSheet`
 * and D13: this module deliberately has no parent screen, because moving your own entry is open to
 * Child, Parent and Administrator and the server refuses what it should. The form offers the move to
 * everybody and renders the refusal verbatim; it does not decide who may move whose plans, and must
 * not learn to.
 *
 * ⚠ **It opens on the entry's current day and times, never blank**, and that is correctness rather
 * than convenience. `Reschedule` carries the two times as well as the day, so a form submitted with
 * the time boxes empty does not leave the time alone — it turns the entry into an all-day one.
 * Opening on the current values is what makes "just change the day" mean just that.
 *
 * No draft is kept. `ScheduleEventSheet` keeps one because a half-written new entry is lost work;
 * here every field already has the right answer in it, so a restored draft could only be a stale
 * copy of a day the entry may since have been moved off by somebody else's phone.
 *
 * The fields are hand-authored — `Field` plus the primitives — rather than `CommandForm`'s bound
 * fields, for the reason the schedule sheet gives: those draw their own dialog chrome and this
 * already lives inside a `Sheet`.
 */
export const RescheduleEventSheet = ({
    open,
    calendarEvent,
    entry,
    onClose,
    onMoved,
}: RescheduleEventSheetProps) => {
    const copy = strings.calendar.move;
    const [reschedule] = Reschedule.use();

    const [opened, setOpened] = useState<MoveDraft>(() => moveDraftFrom(entry));
    const [draft, setDraft] = useState<MoveDraft>(() => moveDraftFrom(entry));
    const [problems, setProblems] = useState<readonly string[]>([]);
    const [busy, setBusy] = useState(false);

    // Re-read on every opening rather than once at mount: the sheet stays mounted between openings,
    // and the entry may have been moved by another tab — or by the last save on this one — since.
    // `opened` is kept beside the live draft so "has anything actually changed" compares against
    // where the entry stood when this form was opened, not against where it started life.
    useEffect(() => {
        if (!open) return;
        const fresh = moveDraftFrom(entry);
        setOpened(fresh);
        setDraft(fresh);
        setProblems([]);
        setBusy(false);
    }, [open, entry]);

    const set = <TKey extends keyof MoveDraft>(key: TKey, value: MoveDraft[TKey]) =>
        setDraft(current => ({ ...current, [key]: value }));

    const settled = isUnchanged(draft, opened);

    const submit = async () => {
        setBusy(true);
        setProblems([]);

        const values = toMoveValues(draft);

        reschedule.calendarEvent = calendarEvent;
        reschedule.on = DateOnly.parse(values.on);
        // `undefined` from the state module means "no clock time", and the wire spelling of that is
        // the midnight sentinel. The command properties are not nullable, because no event property
        // in this module is.
        reschedule.startsAt = TimeOnly.parse(values.startsAt ?? unsetTime);
        reschedule.endsAt = TimeOnly.parse(values.endsAt ?? unsetTime);

        const result = await reschedule.execute();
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

        onMoved();
    };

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
                        iconLeft='arrow-right'
                        disabled={!canMove(draft) || settled}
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

                {/*
                 * A disabled control that says nothing is the thing this project calls the worst of
                 * the available outcomes, so the reason is written beside it rather than left for
                 * somebody to work out by tapping.
                 */}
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

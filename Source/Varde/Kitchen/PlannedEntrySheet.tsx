import { useEffect, useState } from 'react';

import { Button, Field, Select, Sheet } from 'Components';
import strings, { format } from 'Strings';

import { formatDayAndMonth, formatWeekday, type DateParts } from './kitchenDates';

import type { Locale } from 'Strings';

/** A day a plan may be moved onto. Both the week view's and the planner's days satisfy this. */
export interface MovableDay {
    /** A stable handle for the day. */
    readonly key: string;
    /** The day itself. */
    readonly date: DateParts;
    /** The day has been and gone. */
    readonly isPast: boolean;
}

/** Props for {@link PlannedEntrySheet}. */
export interface PlannedEntrySheetProps {
    /** Whether the sheet is up. */
    open: boolean;
    /** Called when it is dismissed. */
    onClose: () => void;
    /** What the planned dish is called. */
    entryName: string | undefined;
    /** The seven days of the week on screen, which are where it may move to. */
    days: readonly MovableDay[];
    /** The language being rendered, for `Intl` date formatting. */
    locale: Locale;
    /** A command is in flight. */
    busy: boolean;
    /** What the server said when it refused, in its own words. */
    error?: string;
    /** Called with the day the plan should move to. */
    onMove: (to: DateParts) => void;
    /** Called when the plan should come off the calendar. */
    onClear: () => void;
}

/**
 * What a parent can still decide about a plan: move it, or take it off.
 *
 * ⚠ **Tap the entry, then tap the day.** Not drag-and-drop, and the choice is worth recording
 * because the corpus does not make it: `Calendar.cs` says only that "the calendar can offer to move
 * or clear it". The tap targets here run from 44 px to 88 px and `UX.md` §6.5 forbids any animation
 * that moves a tap target the user is aiming at — dragging a card across a seven-column grid on a
 * wall tablet is that anti-pattern with extra steps.
 *
 * A cleared plan is not deleted. It stays in the log and drops off the calendar, the way a retired
 * chore and a withdrawn reward do, which is why the control says "take it off" rather than "delete".
 */
export const PlannedEntrySheet = ({
    open,
    onClose,
    entryName,
    days,
    locale,
    busy,
    error,
    onMove,
    onClear,
}: PlannedEntrySheetProps) => {
    const [chosenDay, setChosenDay] = useState<string | undefined>(undefined);

    useEffect(() => {
        if (!open) setChosenDay(undefined);
    }, [open]);

    const plan = strings.kitchen.plan;
    const target = days.find(day => day.key === chosenDay);

    // Moving into the past is refused by `MoveValidator`, in the household's language. Offering only
    // the days it can accept is an affordance; a refusal that still happens is rendered as worded.
    const movableTo = days.filter(day => !day.isPast);

    return (
        <Sheet
            open={open}
            onClose={onClose}
            title={entryName ? format(plan.entryTitle, { name: entryName }) : plan.move}
            footer={
                <div className='flex flex-wrap justify-between gap-3'>
                    <Button
                        variant='danger'
                        size='md'
                        iconLeft='x'
                        loading={busy}
                        disabled={busy}
                        onClick={onClear}
                    >
                        {plan.clear}
                    </Button>
                    <div className='flex flex-wrap gap-3'>
                        <Button variant='ghost' size='md' onClick={onClose}>
                            {strings.kitchen.register.cancel}
                        </Button>
                        <Button
                            variant='primary'
                            size='md'
                            loading={busy}
                            disabled={!target || busy}
                            onClick={() => target && onMove(target.date)}
                        >
                            {plan.move}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className='flex flex-col gap-4'>
                {error && (
                    <p role='alert' className='text-home-body-s font-medium text-home-overdue-ink'>
                        {error}
                    </p>
                )}

                <Field label={plan.chooseDay}>
                    {({ id }) => (
                        <Select
                            id={id}
                            value={chosenDay ?? undefined}
                            options={movableTo.map(day => ({
                                value: day.key,
                                label: `${formatWeekday(day.date, locale)} ${formatDayAndMonth(day.date, locale)}`,
                            }))}
                            onChange={value => setChosenDay(value)}
                            size='lg'
                            placeholder={plan.chooseDay}
                        />
                    )}
                </Field>
            </div>
        </Sheet>
    );
};

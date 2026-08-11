import { DialogResult, useDialogContext } from '@cratis/arc.react/dialogs';
import { CommandDialog } from '@cratis/components/CommandDialog';
import { Guid } from '@cratis/fundamentals';
import { useState } from 'react';

import {
    ChoreCard,
    HomeTextField,
    IconButton,
    PlainList,
    TextInput,
    fieldLabel,
    helperText,
} from 'Components';
import strings, { format } from 'Strings';

import { ChoreKind } from '../ChoreKind';
import { Describe } from './Describe';
import {
    type ChoreDescriptionLike,
    mostSteps,
    openingDraft,
    stepChanged,
    stepRemoved,
    stepRows,
    stepsToSend,
} from './describeChoreState';

/** Props for {@link DescribeChoreDialog}. */
export interface DescribeChoreDialogProps {
    /** The chore being described, as a string. */
    choreId: string;
    /** What the chore is called on the board. */
    title: string;
    /** Whether it is a duty or a paid job — the preview shows money only for an oppdrag. */
    kind: ChoreKind;
    /** What it pays. */
    reward: number;
    /** What it gives in experience. */
    experience: number;
    /** The level it unlocks at, for the preview's meter. */
    unlocksAt: number;
    /**
     * What the chore currently says, or undefined when nobody has described it.
     *
     * ⚠ Required, not a convenience. `Describe` replaces all four fields at once, so a form that
     * opened without this would send four empty ones the moment a parent came back to reword the
     * reason — deleting the steps and the first move silently, days before anybody noticed.
     */
    description?: ChoreDescriptionLike;
}

/**
 * The description form: where a chore starts, the order it goes in, what finished looks like, and
 * why it exists at all.
 *
 * ── What this form is careful about ──────────────────────────────────────────────────────────────
 *
 * Four optional fields, and the risk is entirely that a parent reads them as four things they now
 * have to fill in. The copy does most of that work — see `parent.describeForm` — and the shape does
 * the rest: nothing is marked required, Save is live from the moment the form opens, and the steps
 * offer one empty row rather than an *Add step* button that implies a list wants filling.
 *
 * **Steps never gate completion, and nothing here should ever suggest they might.** There is no
 * ordering control, no numbering beyond the row's own position, and no tick — a tick is a thing the
 * child's board offers for the length of a session and never records. If a "mark step done" control
 * ever appears anywhere, it is a client-side toggle and it stays one.
 *
 * **No draft store**, unlike `DefineChoreDialog`, and the reason is not that this form is shorter.
 * A draft here would have to be reconciled against a stored server value that may have changed while
 * the draft sat in the browser, and a restore that silently wins over the current description is the
 * exact data loss this whole file is arranged to prevent. Losing three typed sentences to a sign-out
 * is the smaller harm.
 *
 * Validation failures come back from `DescribeValidator` already localized and land under the field
 * that caused them; the form re-implements no rule. The one thing it does client-side is drop the
 * blank row before sending, because that row is the form's own furniture rather than something a
 * parent typed.
 */
export const DescribeChoreDialog = ({
    choreId,
    title,
    kind,
    reward,
    experience,
    unlocksAt,
    description,
}: DescribeChoreDialogProps) => {
    const { closeDialog } = useDialogContext();
    const f = strings.parent.chores.describeForm;

    const opening = openingDraft(description);

    /*
     * The steps are the one part of this form that is not a `CommandForm` field. There is no
     * command-form field for a list of strings, and the shape a list needs — a row appearing as the
     * one above is filled, a row disappearing when it is emptied — is a decision rather than a
     * binding, which is why it lives in `describeChoreState` and is specced there without a DOM.
     */
    const [rows, setRows] = useState<string[]>(() => stepRows(description?.steps ?? []));

    // Mirrored so the preview can redraw as the first move is typed. The command instance is not
    // observable from here, and `onFieldChange` is the documented way to be told it moved.
    const [firstMove, setFirstMove] = useState(opening.firstMove);

    const atCapacity = rows.filter(row => row.trim().length > 0).length >= mostSteps;

    return (
        <CommandDialog<Describe>
            command={Describe}
            visible
            title={f.title}
            okLabel={strings.common.save}
            cancelLabel={strings.parent.shared.cancel}
            /*
             * The chore id is set here rather than in `onBeforeExecute` because it is never bound to
             * a field: it arrives already decided, and it is what routes the event onto the chore's
             * own stream. The three prose fields open holding whatever is stored — see
             * `openingDraft` for why that is load-bearing rather than a nicety.
             */
            initialValues={{
                choreId: Guid.parse(choreId),
                firstMove: opening.firstMove,
                doneLooksLike: opening.doneLooksLike,
                whyItMatters: opening.whyItMatters,
            }}
            onFieldChange={(_command, fieldName, _oldValue, newValue) => {
                if (fieldName === 'firstMove') setFirstMove(String(newValue ?? ''));
            }}
            onBeforeExecute={command => {
                command.steps = stepsToSend(rows);
                return command;
            }}
            onSuccess={() => closeDialog(DialogResult.Ok)}
            onCancel={() => closeDialog(DialogResult.Cancelled)}
        >
            <div className='flex flex-col gap-5 py-1'>
                <div className='flex flex-col gap-1'>
                    <p className='text-home-body font-semibold text-home-text-primary'>
                        {format(f.subtitle, { title })}
                    </p>
                    <p className={helperText}>{f.intro}</p>
                </div>

                <div className='flex flex-col gap-1'>
                    <HomeTextField<Describe>
                        value={command => command.firstMove}
                        title={f.firstMoveField.label}
                        placeholder={f.firstMoveField.placeholder}
                        maxLength={80}
                    />
                    <p className={helperText}>{f.firstMoveField.help}</p>
                </div>

                <div className='flex flex-col gap-2'>
                    <span className={fieldLabel}>{f.stepsField.label}</span>
                    <PlainList className='flex flex-col gap-2' ariaLabel={f.stepsField.label}>
                        {rows.map((row, index) => (
                            <li
                                // The row's position IS its identity here: steps have no id, because
                                // nothing addresses one — see `ChoreDescription` for why the whole
                                // list is rewritten rather than edited a child at a time.
                                // eslint-disable-next-line react/no-array-index-key
                                key={index}
                                className='flex items-center gap-2'
                            >
                                <TextInput
                                    value={row}
                                    placeholder={f.stepsField.placeholder}
                                    maxLength={80}
                                    aria-label={f.stepsField.placeholder}
                                    onChange={event =>
                                        setRows(current =>
                                            stepChanged(current, index, event.target.value)
                                        )
                                    }
                                />
                                {row.trim().length > 0 && (
                                    <IconButton
                                        icon='trash'
                                        variant='ghost'
                                        label={format(f.stepsField.removeLabel, {
                                            number: index + 1,
                                        })}
                                        onClick={() =>
                                            setRows(current => stepRemoved(current, index))
                                        }
                                    />
                                )}
                            </li>
                        ))}
                    </PlainList>
                    <p className={helperText}>
                        {atCapacity
                            ? format(f.stepsField.full, { max: mostSteps })
                            : format(f.stepsField.help, { max: mostSteps })}
                    </p>
                </div>

                <div className='flex flex-col gap-1'>
                    <HomeTextField<Describe>
                        value={command => command.doneLooksLike}
                        title={f.doneLooksLikeField.label}
                        placeholder={f.doneLooksLikeField.placeholder}
                        maxLength={140}
                    />
                    <p className={helperText}>{f.doneLooksLikeField.help}</p>
                </div>

                <div className='flex flex-col gap-1'>
                    <HomeTextField<Describe>
                        value={command => command.whyItMatters}
                        title={f.whyItMattersField.label}
                        placeholder={f.whyItMattersField.placeholder}
                        maxLength={140}
                    />
                    <p className={helperText}>{f.whyItMattersField.help}</p>
                </div>

                {/*
                 * The card as the member will see it, redrawing as the first move is typed.
                 *
                 * It is here because a first move is the one field in this form that a parent can
                 * get subtly wrong in a way only the card reveals: writing step one instead of the
                 * thing before step one reads fine in a text box and reads as an order on a card.
                 * Non-interactive — no `onComplete` — so the preview cannot complete anything.
                 */}
                <div className='flex flex-col gap-2'>
                    <span className={fieldLabel}>{f.preview.label}</span>
                    <ChoreCard
                        title={title}
                        unlocksAt={unlocksAt}
                        reward={kind === ChoreKind.oppdrag ? reward : undefined}
                        experience={experience}
                        firstMove={firstMove.trim().length > 0 ? firstMove : undefined}
                    />
                </div>
            </div>
        </CommandDialog>
    );
};

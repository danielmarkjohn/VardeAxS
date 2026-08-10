import { useState } from 'react';

import { Button, Field, Select, Sheet, TextInput } from 'Components';
import strings from 'Strings';

import { commandProblems } from '../../../commandProblems';
import { ListKind } from '../../ListKind';
import { Start } from './Start';

/** Props for {@link StartListSheet}. */
export interface StartListSheetProps {
    /** Whether the sheet is open. */
    readonly open: boolean;
    /** Closes it without starting anything. */
    readonly onClose: () => void;
    /** Called with the new list's id once the server has accepted it. */
    readonly onStarted: (listId: string) => void;
}

/**
 * The longest a list name may be, mirroring `StartValidator`.
 *
 * An input affordance rather than a rule: the generated client validator carries the same number and
 * refuses in hard-coded English, so the field is capped where the rule is and the rule never fires.
 */
const listTitleLimit = 60;

/**
 * The kinds a list can be, in the order the picker offers them.
 *
 * `none` is deliberately absent. It is the unset enum value, not a choice — offering it would ask
 * somebody to pick "no kind" when what they mean is "other", which the list already has.
 */
const kindChoices: readonly ListKind[] = [
    ListKind.groceries,
    ListKind.shopping,
    ListKind.hardware,
    ListKind.packing,
    ListKind.toFix,
    ListKind.other,
];

/** What each kind reads as. Read inside the render so it follows the language toggle. */
const labelFor = (kind: ListKind): string => {
    switch (kind) {
        case ListKind.groceries:
            return strings.planning.lists.kind.groceries;
        case ListKind.shopping:
            return strings.planning.lists.kind.shopping;
        case ListKind.hardware:
            return strings.planning.lists.kind.hardware;
        case ListKind.packing:
            return strings.planning.lists.kind.packing;
        case ListKind.toFix:
            return strings.planning.lists.kind.toFix;
        case ListKind.other:
        case ListKind.none:
        default:
            return strings.planning.lists.kind.none;
    }
};

/**
 * Starts a shared household list.
 *
 * Two fields, one of them optional, and the kind pre-picked as groceries — the list a household
 * starts most. `ListKind` only ever decides an icon, so getting it wrong costs nothing and nobody
 * should be made to think about it before they can write "Rema" down.
 */
export const StartListSheet = ({ open, onClose, onStarted }: StartListSheetProps) => {
    const [start] = Start.use();
    const [title, setTitle] = useState('');
    const [kind, setKind] = useState<ListKind>(ListKind.groceries);
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    const canStart = title.trim().length > 0;

    const close = () => {
        setTitle('');
        setKind(ListKind.groceries);
        setProblems([]);
        onClose();
    };

    const submit = async () => {
        setProblems([]);
        setBusy(true);

        start.title = title.trim();
        start.kind = kind;
        const result = await start.execute();

        setBusy(false);

        if (!result.isSuccess) {
            setProblems(
                commandProblems(
                    result.validationResults.map(rejection => rejection.message),
                    result.exceptionMessages
                )
            );
            return;
        }

        const listId = result.response?.toString();
        setTitle('');
        setKind(ListKind.groceries);
        if (listId) onStarted(listId);
        onClose();
    };

    return (
        <Sheet
            open={open}
            onClose={close}
            title={strings.planning.lists.newListTitle}
            footer={
                <Button
                    variant='primary'
                    size='child'
                    block
                    loading={busy}
                    disabled={!canStart}
                    onClick={() => void submit()}
                >
                    {strings.planning.lists.start}
                </Button>
            }
        >
            <div className='flex flex-col gap-4'>
                <Field
                    label={strings.planning.lists.listTitle}
                    required
                    error={problems[0]}
                >
                    {({ id, invalid }) => (
                        <TextInput
                            id={id}
                            size='lg'
                            autoFocus
                            value={title}
                            invalid={invalid}
                            maxLength={listTitleLimit}
                            placeholder={strings.planning.lists.listTitlePlaceholder}
                            onChange={event => setTitle(event.target.value)}
                        />
                    )}
                </Field>

                <Field label={strings.planning.lists.kindLabel}>
                    {({ id }) => (
                        <Select
                            id={id}
                            size='lg'
                            value={kind}
                            options={kindChoices.map(choice => ({
                                value: choice,
                                label: labelFor(choice),
                            }))}
                            onChange={value => setKind(value)}
                        />
                    )}
                </Field>

                {problems.slice(1).map(problem => (
                    <p
                        key={problem}
                        role='alert'
                        className='text-home-body font-medium text-home-overdue-ink'
                    >
                        {problem}
                    </p>
                ))}
            </div>
        </Sheet>
    );
};

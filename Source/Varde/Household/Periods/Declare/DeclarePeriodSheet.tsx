import { DateOnly } from '@cratis/fundamentals';
import { useState } from 'react';

import { Button, Field, PlainList, Select, Sheet, TextInput, errorText, helperText } from 'Components';
import strings from 'Strings';

import { commandProblems } from '../../../commandProblems';
import { PeriodKind } from '../PeriodKind';
import { Declare } from './Declare';

/** Props for {@link DeclarePeriodSheet}. */
export interface DeclarePeriodSheetProps {
    /** Whether the sheet is open. */
    open: boolean;
    /** Called when the sheet is dismissed without declaring anything. */
    onClose: () => void;
    /** Called once the household stream has the announcement on it. */
    onDeclared: () => void;
}

/**
 * The longest a period name may be, mirroring `PeriodNameValidator.MaximumLength`.
 *
 * A `maxLength` on the box rather than a rule: it stops the typing at the ceiling instead of
 * accepting forty-one characters and refusing them afterwards. The rule itself is still the
 * server's, and still the only thing that decides.
 */
const periodNameLimit = 40;

/** What the form holds before anybody types into it. */
const emptyDraft = {
    name: '',
    kind: PeriodKind.ferie as PeriodKind,
    from: '',
    until: '',
};

type Draft = typeof emptyDraft;

/**
 * Whether there is enough here to send.
 *
 * ⚠ **Only presence, never a rule.** Whether the last day may precede the first is
 * `DeclareValidator`'s and it answers already localized; a copy of it here would be a second rule to
 * keep in step, and the copy is the one that goes stale. What this gates is the three boxes being
 * filled at all, because a command with an unset property is refused by the client in hardcoded
 * English before it ever reaches the server that could explain itself.
 */
const isReadyToSave = (draft: Draft): boolean =>
    draft.name.trim().length > 0 &&
    draft.from.length > 0 &&
    draft.until.length > 0 &&
    draft.kind !== PeriodKind.none;

/**
 * The declare-a-period form.
 *
 * Four fields, which is the whole feature: what the household calls it, what changes, and the two
 * days. A parent types five of these a year, so it is a sheet rather than a screen.
 *
 * ── Why the kind is a choice and the holiday is not ──────────────────────────────────────────────
 *
 * The tempting form has a dropdown of the five Norwegian school holidays. `PeriodKind` refuses it:
 * a taxonomy somebody has to maintain, unable to express «besteforeldrene i to uker», and every
 * value in it would change exactly the same behaviour. So the name is free text — the household's
 * own word, which is what the banner says back to a child — and the only chosen value is what the
 * period *does*. Both consequences are printed under the choice, because "Ferie" and "Borte" say
 * nothing about a chore board to the person picking between them.
 *
 * A period entirely in the past is deliberately allowed through. A household writing down last
 * week's hyttetur has done nothing wrong and nothing follows from it — a board is only ever computed
 * for today, and there is no backward recomputation for it to trigger.
 */
export const DeclarePeriodSheet = ({ open, onClose, onDeclared }: DeclarePeriodSheetProps) => {
    const p = strings.household.periods;
    const [declare] = Declare.use();
    const [draft, setDraft] = useState<Draft>(emptyDraft);
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    const close = () => {
        setDraft(emptyDraft);
        setProblems([]);
        onClose();
    };

    const submit = async () => {
        setProblems([]);
        setBusy(true);

        // Every property, every time. `useCommand` builds the instance once and the household screen
        // keeps this sheet mounted, so a property left unassigned still holds what the previous save
        // put there — which is how a second period silently inherits the first one's dates.
        declare.name = draft.name.trim();
        declare.kind = draft.kind;
        declare.from = DateOnly.parse(draft.from);
        declare.until = DateOnly.parse(draft.until);

        const result = await declare.execute();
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

        declare.clear();
        setDraft(emptyDraft);
        onDeclared();
        close();
    };

    const kindOptions = [
        { value: PeriodKind.ferie, label: p.kinds.ferie },
        { value: PeriodKind.borte, label: p.kinds.away },
    ];

    return (
        <Sheet
            open={open}
            onClose={close}
            title={p.form.title}
            footer={
                <Button
                    variant='primary'
                    size='child'
                    block
                    loading={busy}
                    disabled={!isReadyToSave(draft)}
                    onClick={() => void submit()}
                >
                    {strings.common.save}
                </Button>
            }
        >
            <div className='flex flex-col gap-4'>
                <Field label={p.form.nameField.label} required error={problems[0]}>
                    {({ id, invalid }) => (
                        <TextInput
                            id={id}
                            size='lg'
                            autoFocus
                            value={draft.name}
                            invalid={invalid}
                            maxLength={periodNameLimit}
                            placeholder={p.form.nameField.placeholder}
                            onChange={event => setDraft({ ...draft, name: event.target.value })}
                        />
                    )}
                </Field>
                <p className={helperText}>{p.form.nameField.help}</p>

                <Field label={p.form.kindField.label} required>
                    {({ id }) => (
                        <Select
                            id={id}
                            size='lg'
                            value={draft.kind}
                            options={kindOptions}
                            onChange={value => setDraft({ ...draft, kind: value })}
                        />
                    )}
                </Field>

                {/* Both consequences, always, rather than only the chosen one. The difference
                    between them IS the decision, and a parent picking between two labels cannot
                    make it from the labels. */}
                <PlainList ariaLabel={p.form.kindField.label} className={helperText}>
                    <li>{p.kindHelp.ferie}</li>
                    <li>{p.kindHelp.away}</li>
                </PlainList>

                <Field label={p.form.fromField.label} required>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            type='date'
                            size='lg'
                            value={draft.from}
                            onChange={event => setDraft({ ...draft, from: event.target.value })}
                        />
                    )}
                </Field>

                <Field label={p.form.untilField.label} required>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            type='date'
                            size='lg'
                            value={draft.until}
                            onChange={event => setDraft({ ...draft, until: event.target.value })}
                        />
                    )}
                </Field>
                <p className={helperText}>{p.form.help}</p>

                {/* The first refusal is drawn under the name box, where a refusal usually belongs.
                    Anything beyond it — the date rule, the kind rule, a constraint — has no field
                    of its own and would otherwise be swallowed. A control that stops spinning and
                    says nothing is the worst of the three outcomes. */}
                {problems.length > 1 && (
                    <PlainList ariaLabel={p.form.title} className={errorText}>
                        {problems.slice(1).map(problem => (
                            <li key={problem}>{problem}</li>
                        ))}
                    </PlainList>
                )}
            </div>
        </Sheet>
    );
};

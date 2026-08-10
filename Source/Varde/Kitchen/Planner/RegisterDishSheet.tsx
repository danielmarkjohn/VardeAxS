import { useEffect, useRef, useState } from 'react';

import { Button, Field, Select, Sheet, TextInput, cn, helperText } from 'Components';
import strings from 'Strings';

import type { DishKindName } from '../kitchenTags';
import { mainIngredientMaskOf, occasionMaskOf } from '../kitchenTags';
import { For as SuggestTags } from '../Suggestions/Suggestions';
import { DishTagFields } from './DishTagFields';
import {
    attentionValueOf,
    canRegister,
    canSuggest,
    dietValueOf,
    dishKindValueOf,
    effortValueOf,
    maximumIngredientsLength,
    maximumNameLength,
    noTags,
    selectionFromProposal,
    type DishTagSelection,
} from './dishTagsState';

/** Everything a `Register` command needs, assembled by the sheet and executed by the page. */
export interface DishRegistration {
    /** What the household calls it. */
    readonly name: string;
    /** What sort of thing it is. */
    readonly kind: ReturnType<typeof dishKindValueOf>;
    /** What goes in it, as the household wrote it down. */
    readonly ingredients: string;
    /** The protein mask. */
    readonly mainIngredients: ReturnType<typeof mainIngredientMaskOf>;
    /** What it leaves out. */
    readonly diet: ReturnType<typeof dietValueOf>;
    /** How much work it is. */
    readonly effort: ReturnType<typeof effortValueOf>;
    /** Whether it needs tending. */
    readonly attention: ReturnType<typeof attentionValueOf>;
    /** The occasion mask. */
    readonly occasions: ReturnType<typeof occasionMaskOf>;
}

/** Props for {@link RegisterDishSheet}. */
export interface RegisterDishSheetProps {
    /** Whether the sheet is up. */
    open: boolean;
    /** Called when it is dismissed. */
    onClose: () => void;
    /** The command is in flight. */
    busy: boolean;
    /** What the server said when it refused, in its own words. */
    error?: string;
    /** Called with everything `Register` needs. */
    onRegister: (registration: DishRegistration) => void;
}

/** How long the typing has to stop before the tag suggestion is asked for. */
const suggestAfterMs = 400;

/**
 * Writing a dish into the kitchen book.
 *
 * ── The suggestion is a proposal, and stays one ──────────────────────────────────────────────────
 *
 * As the name and the ingredient note settle, `Suggestions.For` is asked what the words point at and
 * the answer pre-ticks the boxes. It is never applied: `TagSuggester` has no command and no event,
 * so there is no path by which the app writes its own tag, and the only thing that reaches the
 * server is what the parent left ticked. The moment a tick is touched by hand the proposals stop
 * overwriting the form — a suggestion that keeps re-appearing after it has been dismissed is not a
 * suggestion.
 *
 * ⚠ `ForValidator` is a **query** validator carrying `name` notEmpty, so the query is gated behind
 * `canSuggest` through `For.when(...)`. Calling it on a blank form would fail client-side with a
 * hard-coded English message from inside `@cratis/arc`, in front of a Norwegian household.
 *
 * ── Why the submit control is disabled rather than validating ────────────────────────────────────
 *
 * `RegisterValidator` also ships client-side, and its `notEmpty` on `name` has the same English
 * message. Disabling the button while the name is blank means that rule cannot fire, so every
 * refusal a person actually sees — the duplicate-name constraint, the meat-free-beside-a-protein
 * rule — comes from the server, already localized, and is rendered exactly as it was worded.
 */
export const RegisterDishSheet = ({
    open,
    onClose,
    busy,
    error,
    onRegister,
}: RegisterDishSheetProps) => {
    const register = strings.kitchen.register;
    const dish = strings.kitchen.dish;

    const [name, setName] = useState('');
    const [kind, setKind] = useState<DishKindName | undefined>(undefined);
    const [ingredients, setIngredients] = useState('');
    const [tags, setTags] = useState<DishTagSelection>(noTags);

    /** Set the first time a tick is touched by hand. Proposals stop landing after that. */
    const [touched, setTouched] = useState(false);

    const [settled, setSettled] = useState({ name: '', ingredients: '' });

    useEffect(() => {
        const timer = window.setTimeout(() => setSettled({ name, ingredients }), suggestAfterMs);
        return () => window.clearTimeout(timer);
    }, [name, ingredients]);

    // A sheet re-opened must be a blank form. Anything else would offer to register the dish the
    // parent decided against a moment ago.
    useEffect(() => {
        if (open) return;
        setName('');
        setKind(undefined);
        setIngredients('');
        setTags(noTags);
        setTouched(false);
        setSettled({ name: '', ingredients: '' });
    }, [open]);

    const [proposal] = SuggestTags.when(open && canSuggest(settled.name)).use({
        name: settled.name,
        ingredients: settled.ingredients,
    });

    const applied = useRef<string | undefined>(undefined);
    const proposalData = proposal.data;

    useEffect(() => {
        if (touched || !proposalData) return;

        // Keyed on the proposal's own content: the query hands back a fresh object on every poll,
        // and re-applying an identical proposal would fight a parent mid-tap.
        const signature = JSON.stringify([
            proposalData.mainIngredients,
            proposalData.diet,
            proposalData.effort,
            proposalData.attention,
            proposalData.occasions,
        ]);
        if (applied.current === signature) return;

        applied.current = signature;
        setTags(selectionFromProposal(proposalData));
    }, [proposalData, touched]);

    const submit = () =>
        onRegister({
            name: name.trim(),
            kind: dishKindValueOf(kind),
            ingredients,
            mainIngredients: mainIngredientMaskOf(tags.mainIngredients),
            diet: dietValueOf(tags.diet),
            effort: effortValueOf(tags.effort),
            attention: attentionValueOf(tags.attention),
            occasions: occasionMaskOf(tags.occasions),
        });

    const hasProposal = !touched && proposal.data !== undefined && canSuggest(settled.name);

    return (
        <Sheet
            open={open}
            onClose={onClose}
            title={register.title}
            side='right'
            footer={
                <div className='flex flex-wrap justify-end gap-3'>
                    <Button variant='ghost' size='md' onClick={onClose}>
                        {register.cancel}
                    </Button>
                    <Button
                        variant='primary'
                        size='md'
                        loading={busy}
                        disabled={busy || !canRegister(name, kind)}
                        onClick={submit}
                    >
                        {register.save}
                    </Button>
                </div>
            }
        >
            <div className='flex flex-col gap-5'>
                {error && (
                    <p role='alert' className='text-home-body-s font-medium text-home-overdue-ink'>
                        {error}
                    </p>
                )}

                <Field label={dish.name} required>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            value={name}
                            maxLength={maximumNameLength}
                            size='lg'
                            onChange={event => setName(event.target.value)}
                        />
                    )}
                </Field>

                <Field label={dish.kindLabel} required>
                    {({ id }) => (
                        <Select
                            id={id}
                            value={kind ?? undefined}
                            options={(['dinner', 'baking', 'drink', 'procedure'] as const).map(
                                name_ => ({ value: name_, label: dish.kind[name_] })
                            )}
                            onChange={value => setKind(value)}
                            size='lg'
                            placeholder={dish.kindLabel}
                        />
                    )}
                </Field>

                <Field label={dish.ingredients}>
                    {({ id }) => (
                        <textarea
                            id={id}
                            value={ingredients}
                            rows={4}
                            maxLength={maximumIngredientsLength}
                            onChange={event => setIngredients(event.target.value)}
                            className={cn(
                                'w-full rounded-home-md border-2 border-home-border-default bg-home-surface',
                                'px-4 py-3 text-home-body text-home-text-primary outline-none',
                                'focus:border-home-border-focus focus:shadow-[var(--home-ring-focus)]'
                            )}
                        />
                    )}
                </Field>

                {hasProposal && <p className={helperText}>{register.suggested}</p>}

                <DishTagFields
                    selection={tags}
                    onChange={next => {
                        setTouched(true);
                        setTags(next);
                    }}
                />
            </div>
        </Sheet>
    );
};

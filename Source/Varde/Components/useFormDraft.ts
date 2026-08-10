/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Keeping a half-filled form, so being interrupted does not cost the whole thing.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The thin half. Every rule — what a key is, whose draft it is, how long one lasts, which fields are
 * never written down — lives in `formDrafts.ts`, which is pure and specified under `for_formDrafts/`.
 * What is here is `window.localStorage`, `Date.now()` and three React hooks, and it is deliberately
 * boring: nothing in this file decides anything.
 *
 * ── Why storage at all ───────────────────────────────────────────────────────────────────────────
 *
 * The wall tablet signs itself out after ninety seconds of stillness (`useIdleSignOut`), which is
 * right for a child tapping a board and wrong for the one thing on that surface that takes minutes:
 * a parent authoring. `NEURODIVERGENCE.md` §3.11.3 puts the executive-function cost of re-entering
 * an abandoned task above the cost of retyping it — losing the work is only the trigger. So the
 * draft has to outlive the React tree, which rules out state, context and a ref, and the sign-out,
 * which rules out anything held per session.
 *
 * ── What this is NOT ─────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ **Nothing here ever touches a command instance.** `useCommand` builds its instance in
 * `useMemo(…, [])` and hands the same one back for the lifetime of the component, which is how an
 * undated task once inherited the previous task's due date — see
 * `Planning/backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md`. A draft written back
 * onto a reused instance would be that defect again, wearing a feature's clothes. A restored draft
 * reaches a `CommandDialog` through `initialValues`, which `CommandForm` applies exactly once, to an
 * instance it has just constructed; and it reaches a hand-authored sheet through that sheet's own
 * `useState`. In both cases the restore happens before the first render and never again.
 *
 * ⚠ **A draft is not a save.** It is never sent, never read by the server, and never seen by another
 * device. Two tablets each keep their own.
 */

import { useCallback, useMemo, useRef } from 'react';

import type { GuidLike } from '../guids';
import {
    draftFromStore,
    draftKeyFor,
    draftToStore,
    holdsSomethingTyped,
    storableValues,
    type DraftForm,
    type DraftValues,
} from './formDrafts';

/**
 * Whether there is a `localStorage` to talk to.
 *
 * Not just server-side rendering: Safari with cookies blocked throws on the *property access*, not
 * on the call, so the guard has to be inside a `try` as well as around it.
 */
const storage = (): Storage | undefined => {
    try {
        if (typeof window === 'undefined') return undefined;
        return window.localStorage;
    } catch {
        // A browser refusing storage is a browser where this feature is off, not an exception in a
        // form a parent is trying to fill in.
        return undefined;
    }
};

/**
 * A form's draft as it stands, for one member.
 *
 * @param form The form.
 * @param memberId The signed-in member.
 * @param alsoExclude Field names this form never persists on top of the global deny-list.
 * @param nowMs Now, for the age check.
 * @returns The values, or `undefined` when there is nothing worth restoring.
 */
export const readFormDraft = (
    form: DraftForm,
    memberId: GuidLike,
    alsoExclude?: readonly string[],
    nowMs: number = Date.now()
): DraftValues | undefined => {
    const key = draftKeyFor(form, memberId);
    const store = storage();
    if (!key || !store) return undefined;

    let raw: string | undefined;
    try {
        raw = store.getItem(key) ?? undefined;
    } catch {
        // Unreadable storage reads as no draft.
        return undefined;
    }

    const values = draftFromStore(raw, { form, memberId, nowMs, alsoExclude });

    // An expired or unreadable draft is deleted on the way past rather than left to be re-read every
    // time the form opens. Nothing else ever cleans these up, and a key that can never be restored
    // is pure litter in a store the household shares with the theme and the language.
    if (!values && raw) clearFormDraft(form, memberId);

    return values;
};

/**
 * Writes a form's draft down for one member.
 *
 * ⚠ Reduced through `storableValues` here as well as in {@link useFormDraft}, and the duplication is
 * the point: this is the last line before the value leaves the process, so the deny-list has to hold
 * at it rather than one layer up. A caller reaching for this function directly — a future
 * autosave, a migration, a spec — must not be able to put a sign-in code into storage by handing
 * over an object with a `pin` on it.
 *
 * @param form The form.
 * @param memberId The signed-in member.
 * @param values What the form is holding.
 * @param nowMs Now, stamped into the envelope.
 */
export const writeFormDraft = (
    form: DraftForm,
    memberId: GuidLike,
    values: object,
    nowMs: number = Date.now()
): void => {
    const key = draftKeyFor(form, memberId);
    const envelope = draftToStore(form, memberId, storableValues(values), nowMs);
    const store = storage();
    if (!key || !envelope || !store) return;

    try {
        store.setItem(key, JSON.stringify(envelope));
    } catch {
        // Quota, or private browsing. Losing a draft is the status quo; throwing out of a keystroke
        // handler is worse than the defect this file exists to fix.
    }
};

/**
 * Deletes a form's draft for one member.
 *
 * @param form The form.
 * @param memberId The signed-in member.
 */
export const clearFormDraft = (form: DraftForm, memberId: GuidLike): void => {
    const key = draftKeyFor(form, memberId);
    const store = storage();
    if (!key || !store) return;

    try {
        store.removeItem(key);
    } catch {
        // Same reasoning as the write.
    }
};

/** What {@link useFormDraft} needs to know. */
export interface UseFormDraftOptions {
    /** Which form this is. */
    readonly form: DraftForm;
    /**
     * The member who is typing.
     *
     * ⚠ Required, and the reason the parameter is not optional-looking: this is the whole
     * wrong-member rule. Pass the signed-in member and nothing else — never a member id off a row, a
     * route or a command payload. `undefined` is a valid answer and turns the feature off.
     */
    readonly memberId: GuidLike;
    /**
     * What the form shows before anybody touches it.
     *
     * Used to tell a draft from a form that was merely opened. A form left exactly as it opened is
     * not a draft, and writing one leaves a key for every screen the household ever glanced at.
     */
    readonly initial?: object;
    /**
     * Field names this form never writes down, on top of the global deny-list.
     *
     * For a field whose value belongs to the moment rather than to the draft — the calendar sheet's
     * day, which comes from the column that was tapped.
     */
    readonly exclude?: readonly string[];
}

/** What {@link useFormDraft} hands back. */
export interface FormDraft {
    /**
     * What was already there when this component mounted, or nothing.
     *
     * Read once per member, before the first render, so it can seed a `useState` initializer or a
     * `CommandDialog`'s `initialValues` without a second render.
     */
    readonly restored: DraftValues | undefined;
    /** The same read, performed now — for a sheet that stays mounted and opens repeatedly. */
    readonly recall: () => DraftValues | undefined;
    /**
     * Writes down what the form is holding.
     *
     * Takes the whole state object: everything secret, everything excluded and everything that is
     * not a primitive is dropped here rather than at the call site, because remembering to drop it
     * is the thing that stops happening. A form holding only what it opened with is deleted rather
     * than written, so this is also how a draft gets tidied away when the last field is emptied.
     */
    readonly remember: (values: object) => void;
    /** Deletes it. For a successful save, and for a dismissal the person meant. */
    readonly forget: () => void;
}

/**
 * Keeps one form's draft, scoped to the member who typed it.
 *
 * ── When a draft is discarded ────────────────────────────────────────────────────────────────────
 *
 * | | |
 * |---|---|
 * | The save succeeded | `forget()`. There is a record now; the draft is a duplicate of it |
 * | The person dismissed the form | `forget()`. A cancel is a decision, not an interruption, and re-offering what somebody just declined is not remembering, it is nagging |
 * | The last field was emptied | `remember()` deletes rather than writes |
 * | A day has passed | `formDrafts.draftLifetimeMs` — the read refuses it and deletes it |
 * | The tab closed, the tablet slept, the idle timer signed out, the parent navigated away | **nothing.** These are the interruptions. The draft is already written and simply stays |
 *
 * The line between the second row and the last is the whole product decision, and it is not
 * "unmount". A dismissal is a person answering the question; an unmount is the world interrupting
 * them. Only the first is an instruction.
 *
 * @param options The form, the member, and what the form starts from.
 * @returns The restored draft and the three operations over it.
 */
export const useFormDraft = ({
    form,
    memberId,
    initial,
    exclude,
}: UseFormDraftOptions): FormDraft => {
    // Held in refs so a call site may pass object and array literals inline — which every call site
    // does — without the callbacks below changing identity on every render and re-firing the effects
    // that depend on them.
    const initialRef = useRef(initial);
    initialRef.current = initial;
    const excludeRef = useRef(exclude);
    excludeRef.current = exclude;

    /*
     * The last payload this hook read or wrote.
     *
     * ⚠ Without it, `savedAt` is renewed by *looking* at the form: the restore lands, the write
     * effect fires on the values it just restored, and the draft's age resets to zero. A draft that
     * re-ages every time a sheet is opened never expires, which quietly removes the one rule that
     * keeps a March draft out of June.
     */
    const lastSeen = useRef<string | undefined>(undefined);

    // A `Guid` is an object, so two reads of the same id are two objects; the string is what may
    // safely sit in a dependency array. See `guids.ts`.
    const scope = useMemo(() => (memberId ?? '').toString(), [memberId]);

    const recall = useCallback(() => {
        const values = readFormDraft(form, scope, excludeRef.current);
        lastSeen.current = values ? JSON.stringify(values) : undefined;
        return values;
    }, [form, scope]);

    const remember = useCallback(
        (values: object) => {
            const storable = storableValues(values, excludeRef.current);

            if (!holdsSomethingTyped(storable, initialRef.current)) {
                lastSeen.current = undefined;
                clearFormDraft(form, scope);
                return;
            }

            const payload = JSON.stringify(storable);
            if (payload === lastSeen.current) return;

            lastSeen.current = payload;
            writeFormDraft(form, scope, storable);
        },
        [form, scope]
    );

    const forget = useCallback(() => {
        lastSeen.current = undefined;
        clearFormDraft(form, scope);
    }, [form, scope]);

    // Keyed on the member, so a second member signing in on the same tablet re-reads under their own
    // scope and gets their own draft or none — never the one still on screen.
    const restored = useMemo(() => recall(), [recall]);

    return useMemo(
        () => ({ restored, recall, remember, forget }),
        [restored, recall, remember, forget]
    );
};

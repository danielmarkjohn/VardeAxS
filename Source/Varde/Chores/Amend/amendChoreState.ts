import { ChoreKind } from '../ChoreKind';
import { canPay, unsetMemberId } from '../Catalog/choresPageState';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the amendment form.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ No value import from `Components` in this file, ever. The barrel reaches `primereact/dropdown`
 * as a directory import that Node's ES resolver rejects under Vitest, so a single value import here
 * would stop every spec file that imports this module from LOADING — which is counted as a failure
 * nowhere. `import type` erases and is fine.
 *
 * Structural inputs rather than the generated `ChoreDefinition` class, so a spec can build a plain
 * object without a `Guid` or the Arc runtime. The read model satisfies these shapes, so the page
 * hands its rows straight in.
 */

/** A chore's current terms, as the amendment form needs to read them. */
export interface AmendableChoreLike {
    /** What the chore is called on the board. */
    readonly title: string;
    /** Whether it is a duty or a paid job. Not amendable; read only to decide what the form shows. */
    readonly kind: ChoreKind;
    /** The level a member must reach before it appears for them. */
    readonly unlocksAt: number;
    /** What it pays. Always nothing for a Plikt. */
    readonly reward: number;
    /** What it gives in experience. */
    readonly experience: number;
    /** The seven-bit day mask it is expected on. */
    readonly schedule: number;
    /** Whether the household needs it done once rather than once per member. */
    readonly isSharedWork: boolean;
    /** Whether it has been taken off the board. */
    readonly isRetired: boolean;
}

/** Every value the amendment form opens holding, as plain values. */
export interface AmendableTerms {
    /** What the chore is called on the board. */
    readonly title: string;
    /** The level a member must reach before it appears for them. */
    readonly unlocksAt: number;
    /** What it pays. */
    readonly reward: number;
    /** What it gives in experience. */
    readonly experience: number;
    /** The seven-bit day mask it is expected on. */
    readonly schedule: number;
    /** The member responsible, as a string, or the unset sentinel for "anyone". */
    readonly assignedTo: string;
    /** Whether the household needs it done once rather than once per member. */
    readonly isSharedWork: boolean;
}

/**
 * What the amendment form opens holding: the chore exactly as it stands.
 *
 * ⚠ **The form has to open full, not empty, and this is the reason rather than a convenience.** The
 * command replaces all seven terms at once. A form that opened blank and sent whatever a parent
 * happened to fill in would silently wipe the weekday mask of anybody who came back only to change
 * the price — and the wipe would be a valid command, so nothing would refuse it. `Chores/Describe`
 * carries the same hazard and the same answer.
 *
 * The assignee is a **string** rather than a parsed `Guid`, and that is what the select needs: it
 * matches an option by value, a `Guid` is an object, and an object never equals the string on the
 * option — so the box reads as empty while the property holds somebody. Worse on this form than on
 * the definition one, because here a wrong-looking assignee is a value that already exists and is
 * about to be overwritten with "Anyone".
 *
 * @param chore The chore as it currently stands.
 * @param assignedTo The member it is assigned to, as a string, or undefined for "anyone".
 * @returns The values the form opens with.
 */
export const amendableTerms = (
    chore: AmendableChoreLike,
    assignedTo: string | undefined
): AmendableTerms => ({
    title: chore.title,
    unlocksAt: chore.unlocksAt,
    reward: chore.reward,
    experience: chore.experience,
    schedule: chore.schedule,
    assignedTo: assignedTo && assignedTo.length > 0 ? assignedTo : unsetMemberId,
    isSharedWork: chore.isSharedWork,
});

/**
 * Whether the amendment form offers a reward box at all.
 *
 * The kind is settled at definition and is not amendable, so unlike the definition form this cannot
 * change while the form is open — a Plikt's amendment form never shows a price field, full stop.
 * That is the affordance; the rule that actually refuses a paying Plikt lives in `AmendValidator`
 * and in `UnlockLadder.RewardFor` on the server, and is enforced whatever the browser does.
 *
 * @param kind The chore's kind, as stored.
 * @returns True for an Oppdrag.
 */
export const offersAPrice = (kind: ChoreKind): boolean => canPay(kind);

/**
 * Whether a chore can be amended at all.
 *
 * A retired chore is refused by `AmendValidator` with a reason, so this is not the rule — it is what
 * stops the control being offered on a row where pressing it can only produce a refusal. A parent
 * who wants a retired chore back needs a different conversation than a price change.
 *
 * @param chore The chore as it currently stands.
 * @returns True when the chore is still on the board.
 */
export const canBeAmended = (chore: AmendableChoreLike): boolean => !chore.isRetired;

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The draft behind "write something down", and the owner picker both sheets share.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure: no React, no Arc, no DOM. `AddTaskSheet` owns the command and the fields; every decision
 * about when the draft is worth sending, and what the owner picker offers, lives here.
 *
 * ⚠ There is exactly one required field, and that is the whole product decision this file encodes.
 * An app that demands a name and a date before it will write something down is an app that stops
 * getting told things — which is precisely the failure this module exists to prevent. The owner and
 * the date are optional and must never block a save.
 *
 * ⚠ Nothing here is a validation rule. `AddValidator` on the server owns those and answers in the
 * household's language; the generated client validator carries the same lengths and answers in
 * hard-coded English, which is why the limits below exist as INPUT AFFORDANCES — a `maxLength`
 * attribute the field cannot exceed and a save control that stays disabled while the title is
 * blank. When neither client rule can fire, every refusal a person actually reads comes from the
 * server, already translated.
 */

import { isUnsetGuid, unsetGuid } from '../../../guids';

/**
 * The longest a task title may be, mirroring `AddValidator`.
 *
 * A reading-distance limit rather than a storage one: 120 characters is roughly what stays legible
 * as one line on a phone held at arm's length.
 */
export const taskTitleLimit = 120;

/** The longest a task note may be, mirroring `AddValidator`. */
export const taskNoteLimit = 500;

/** What the sheet is holding before it is sent. */
export interface TaskDraft {
    /** What needs doing. The only field that has to be filled in. */
    readonly title: string;
    /** Anything worth knowing, or empty. */
    readonly note: string;
    /** The day it is wanted by as `'YYYY-MM-DD'`, or empty for no date. */
    readonly due: string;
    /** The member who is taking it on as a string id, or empty for whoever gets to it. */
    readonly owner: string;
}

/** A sheet that has just been opened. Every optional field starts empty, and stays valid empty. */
export const emptyTaskDraft: TaskDraft = { title: '', note: '', due: '', owner: '' };

/**
 * Whether the draft is worth sending.
 *
 * The title, once trimmed, and nothing else. Whitespace is trimmed rather than accepted because a
 * line reading as blank on the board is indistinguishable from a bug, and the server would refuse
 * it anyway — one round trip later, in a sheet the person has already closed in their head.
 *
 * @param draft The draft.
 * @returns True when there is something to write down.
 */
export const isReadyToSave = (draft: TaskDraft): boolean => draft.title.trim().length > 0;

/**
 * The title as it should reach the command.
 * @param draft The draft.
 * @returns The trimmed title.
 */
export const titleToSend = (draft: TaskDraft): string => draft.title.trim();

/**
 * The note as it should reach the command, or nothing at all.
 *
 * An empty note is left off the payload rather than sent as `''`, so the server resolves it to
 * `Note.None` itself. One sentinel, decided in one place.
 *
 * @param draft The draft.
 * @returns The trimmed note, or `undefined` when there is none.
 */
export const noteToSend = (draft: TaskDraft): string | undefined => {
    const note = draft.note.trim();
    return note.length > 0 ? note : undefined;
};

/**
 * The day a task nobody dated carries on the wire.
 *
 * `DueDate.NotSet` is `DateOnly.MinValue`, which is year 1, and `Add.cs` names it as the intended
 * value for a task with no date rather than as a degenerate one. `Locales/dates.ts` reads the same
 * value back and refuses to render it, so the round trip is closed at both ends.
 */
export const noDueDate = '0001-01-01';

/**
 * The day as it should reach the command — the one that was typed, or {@link noDueDate}.
 *
 * Only a complete `YYYY-MM-DD` counts as typed. A native date input reports a half-typed date as an
 * empty string on most browsers and as a partial one on some, and a partial date parsed leniently
 * becomes a real deadline nobody chose. Everything else resolves to the sentinel.
 *
 * ⚠ **It always returns a day, and leaving the property off the payload is not an option.** Every
 * property on a generated command proxy is declared `isOptional: false`, and `Command.execute()`
 * runs its required-property check *before* it fetches — so an unset `due` is refused by the browser
 * with `'due is required'`, a hardcoded English sentence from `@cratis/arc` naming the camelCase
 * property, in a sheet whose reader is seven and reads Norwegian. The request is never made, so no
 * amount of backend localization can reach it.
 *
 * The sentinel is also what keeps a *previous* task's date off this one. `AddTaskSheet` is mounted
 * permanently by the board and `useCommand` builds its instance once, so a property left unassigned
 * still holds whatever the last save put there — and a conditional assignment is exactly how a task
 * quietly acquires a deadline nobody typed.
 *
 * @param draft The draft.
 * @returns The date as written, or the unset sentinel when there is no usable day in there.
 */
export const dueToSend = (draft: TaskDraft): string =>
    /^\d{4}-\d{2}-\d{2}$/.test(draft.due) ? draft.due : noDueDate;

/**
 * The id an unowned task carries.
 *
 * An alias for {@link unsetGuid}: `Guid.empty` is the backend's unset sentinel — it never uses
 * `null` — so an owner picker set to nobody sends this rather than omitting the field, and
 * `Reassign` uses the same value to hand a task back to whoever gets to it. The name stays because
 * "empty owner" is what the call sites are talking about.
 */
export const emptyOwner = unsetGuid;

/**
 * Whether a task is owned by anybody.
 *
 * ⚠ An unowned task is the failure this whole module exists to stop, and it is not a neutral state:
 * the mental-load failure is never the job somebody has, it is the one everybody assumed somebody
 * else had. That is why `taskBoardState` bands unassigned ABOVE everybody else's.
 *
 * @param owner The owner id as a string, or nothing.
 * @returns True when somebody has taken it on.
 */
export const hasOwner = (owner: string | undefined): boolean => !isUnsetGuid(owner);

/** A member, as an owner picker reads one. */
export interface MemberLike {
    /** The member's id. */
    readonly memberId: { toString(): string };
    /** What the member is shown as. */
    readonly name: string;
    /**
     * What the member is allowed to do, as `MemberRole`'s numeric value — ascending is
     * `Child`, `Parent`, `Administrator`.
     *
     * Structural and optional on purpose. This interface exists so the task sheets do not
     * couple to any one query's shape, and a member without a role still sorts — after the
     * ones that have one, rather than throwing.
     */
    readonly role?: number;
}

/** One choice in an owner picker. */
export interface OwnerOption {
    /** The member id as a string, or empty for nobody. */
    readonly value: string;
    /** What the choice reads as. */
    readonly label: string;
}

/**
 * The choices an owner picker offers, with "nobody" first.
 *
 * Nobody is first and is the default, in both the add sheet and the reassign sheet. Handing
 * something to nobody in particular is a destination rather than a failure to choose — most of what
 * a household has to do is not assigned to anybody when it is first noticed, and the picker should
 * not imply otherwise by making the unowned case the awkward one at the bottom.
 *
 * **The members are ordered by role and then by name, and the order is decided here rather
 * than taken from the server.** Ascending role puts the child first, which is what the
 * picker is most often used for: the commonest thing a household does with this control is
 * hand a task to the youngest person in it.
 *
 * ⚠️ This used to read *"the members arrive in the order the server sent them and stay in
 * it"*, and that was load-bearing without saying so. These sheets were fed by
 * `Progression/Profile.Everyone`, which sorts by role then name **deliberately** — see the
 * deliberate-absences section of `domain.md`, where that ordering is recorded as a decision
 * rather than an accident. When the sheets were moved onto `Household/Members/Listing.AllMembers`
 * to stop shipping every member's earnings into a child's browser, the ordering came with the
 * old query and nobody noticed: measured live, the child moved from **first to last**.
 *
 * The lesson is worth more than the sort. **A behaviour that lives in whichever query happens
 * to feed a component is not a decision, it is a side effect** — and it survives exactly until
 * someone changes the query for an unrelated and correct reason. Ordering a picker is a
 * property of the picker, so it is stated here where the picker is.
 *
 * @param members The household's members.
 * @param nobodyLabel What the unowned choice reads as, from `strings`.
 * @returns The choices, nobody first, then by role and name.
 */
export const ownerOptions = (
    members: readonly MemberLike[] = [],
    nobodyLabel: string
): readonly OwnerOption[] => [
    { value: '', label: nobodyLabel },
    ...[...members]
        .sort(
            (left, right) =>
                (left.role ?? Number.MAX_SAFE_INTEGER) - (right.role ?? Number.MAX_SAFE_INTEGER) ||
                left.name.localeCompare(right.name)
        )
        .map(member => ({ value: member.memberId.toString(), label: member.name })),
];

/**
 * What a member id resolves to as a name.
 *
 * @param members The household's members.
 * @param memberId The id to look up, as a string.
 * @param nobodyLabel What to say when the id is unset or unknown, from `strings`.
 * @returns The member's name, or the fallback.
 */
export const ownerNameFor = (
    members: readonly MemberLike[] = [],
    memberId: string | undefined,
    nobodyLabel: string
): string => {
    if (!memberId || memberId === emptyOwner) return nobodyLabel;
    return members.find(member => member.memberId.toString() === memberId)?.name ?? nobodyLabel;
};

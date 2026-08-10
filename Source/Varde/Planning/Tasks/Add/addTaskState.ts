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
 * The day as it should reach the command, or nothing at all.
 *
 * Only a complete `YYYY-MM-DD` is passed on. A native date input reports a half-typed date as an
 * empty string on most browsers and as a partial one on some, and a partial date parsed leniently
 * becomes a real deadline nobody chose.
 *
 * @param draft The draft.
 * @returns The date as written, or `undefined` when there is no usable day in there.
 */
export const dueToSend = (draft: TaskDraft): string | undefined =>
    /^\d{4}-\d{2}-\d{2}$/.test(draft.due) ? draft.due : undefined;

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
 * The members arrive in the order the server sent them and stay in it.
 *
 * @param members The household's members.
 * @param nobodyLabel What the unowned choice reads as, from `strings`.
 * @returns The choices, nobody first.
 */
export const ownerOptions = (
    members: readonly MemberLike[] = [],
    nobodyLabel: string
): readonly OwnerOption[] => [
    { value: '', label: nobodyLabel },
    ...members.map(member => ({ value: member.memberId.toString(), label: member.name })),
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

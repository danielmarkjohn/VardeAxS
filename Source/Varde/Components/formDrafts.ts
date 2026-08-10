/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * What a half-filled form is allowed to remember, whose it is, and when it stops being wanted.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure: no React, no DOM, no `localStorage`, no clock. `useFormDraft.ts` is the thin adapter that
 * owns all three; every decision worth arguing about lives here, where it can be specified under
 * `for_formDrafts/` without a browser.
 *
 * ⚠ A `when_*` folder name cannot be written with its trailing slash inside a block comment in this
 * language: the star and the slash end the comment, and the rest of the file becomes code. It reads
 * as a syntax error forty lines below the actual cause.
 *
 * ⚠ **The wall tablet is shared, and a draft restored to the wrong member is a far worse defect
 * than a lost draft.** Emily opening the chore form and finding Pappa's half-typed sentence is not
 * an inconvenience, it is the app telling a seven-year-old something that was not hers to read. So
 * the member is not a field inside the draft — it is part of the key, AND it is checked again on
 * the way out of storage. Two locks on one door, because only one of them is visible in a key
 * listing and only the other one survives somebody "tidying up" the key format.
 *
 * ⚠ **Nothing secret is ever written down.** A four-digit PIN is hashed before it reaches the event
 * store precisely because storage keeps things forever, and `localStorage` on a kitchen tablet is
 * the least private storage in the system. {@link neverPersistedFields} is enforced on the way in
 * *and* on the way out, so a form that forgets to exclude its PIN box still cannot leak one, and a
 * value written by an older build cannot be read back by a newer one.
 */

/*
 * The one import that leaves `Components/`, and the only one in the design system that does.
 *
 * `guids.ts` is a zero-dependency leaf whose own header says it exists because five modules had
 * each written the all-zero sentinel out for themselves. Writing a sixth copy here would be that
 * mistake again, and it would be the copy that matters most: an id this module fails to recognise
 * as "nobody" becomes a draft key shared by everyone who is not signed in.
 */
import { guidKey, isUnsetGuid, type GuidLike } from '../guids';

/**
 * The forms that may hold a draft, named rather than free-form.
 *
 * A closed union so two forms cannot collide on one key by accident, and so deleting a form is a
 * `tsc` error at its call site rather than a key nobody ever cleans up. The name is
 * `<module>.<what the person is doing>`, not a component name — renaming `AddTaskSheet` must not
 * silently orphan every draft a household is holding.
 *
 * ⚠ **`household.setPin` is deliberately absent and must stay absent.** That sheet holds one field
 * and that field is a credential; see {@link neverPersistedFields}.
 */
export type DraftForm =
    | 'calendar.scheduleEvent'
    | 'chores.define'
    | 'household.addMember'
    | 'kitchen.registerDish'
    | 'planning.addTask'
    | 'routines.define';

/**
 * What a draft may hold.
 *
 * Primitives only, and that is a decision rather than a limitation of JSON. A `Guid`, a `DateOnly`
 * and a `Weekdays` mask all arrive at a form field as a string or a number; anything richer that
 * reaches this layer is a live object off a command instance or a query result, and writing one
 * down produces a draft that restores as `{}` or as `"[object Object]"` — silently, one build after
 * the shape changed. Dropping it is the loud version of the same outcome.
 */
export type DraftValue = string | number | boolean;

/** A draft, as it is written down and read back. */
export type DraftValues = Readonly<Record<string, DraftValue>>;

/** The key prefix every draft shares, so a listing can tell them from the theme and the locale. */
export const draftKeyPrefix = 'varde-draft';

/**
 * The shape version, spelled into every key.
 *
 * Bumping it strands every draft a household is holding rather than restoring yesterday's field
 * names into today's form. That is the intended trade: a lost draft costs a parent a minute, and a
 * draft decoded against the wrong shape puts a value in a field nobody typed it into.
 */
export const draftSchemaVersion = 1;

/**
 * How long a draft stays worth restoring — one day.
 *
 * The argument is the same one that makes restoring worth building at all, run in reverse. §1.3 of
 * `NEURODIVERGENCE.md`: re-entering an abandoned task costs as much as entering it. Within the day,
 * the draft *is* the re-entry — it is still the same thought, and reading it back is cheaper than
 * retyping it. Past that, the context is gone, and what is restored is no longer a head start: it
 * is a demand. The parent now has to read something they do not remember writing, work out whether
 * they still mean it, and clear it. A draft that outlives its usefulness is its own bug, and the
 * parent who abandoned a chore in March must not meet it in June.
 *
 * One day rather than one hour because the interruption this exists for is not always short — a
 * tablet sleeps, an evening ends, and "the thing I started before dinner" is still the same thought
 * the next morning.
 */
export const draftLifetimeMs = 24 * 60 * 60 * 1000;

/**
 * Field names no form may ever write down, whatever it asks for.
 *
 * A deny-list rather than per-form opt-outs alone, because the per-form list is the thing somebody
 * forgets. `Household/Members/Add` and `Household/Members/SetPin` both carry a PIN; `domain.md`
 * says it is hashed before it reaches the event store because an event store keeps every value
 * forever, and `localStorage` on a shared kitchen tablet is weaker than that, not stronger.
 *
 * Matched case-insensitively on the whole field name. Add to it rather than trusting a call site.
 */
export const neverPersistedFields: readonly string[] = ['pin', 'code', 'password'];

/**
 * The member a draft belongs to, as a key.
 *
 * Lower-cased through {@link guidKey} so two spellings of one id cannot become two drafts, and
 * empty for anybody the app cannot name — nobody signed in, or the all-zero sentinel the backend
 * uses for "no member at all".
 *
 * @param memberId The signed-in member's id, in whatever form the caller has it.
 * @returns The scope, or an empty string when there is no member to scope to.
 */
export const draftScopeFor = (memberId: GuidLike): string =>
    isUnsetGuid(memberId) ? '' : guidKey(memberId);

/**
 * Where a form's draft is written for one member.
 *
 * ⚠ **The member is in the key, and no draft exists without one.** An unscoped key is the whole
 * defect this file is here to prevent: one `varde-draft:v1:chores.define` on a shared tablet is a
 * draft every member of the household opens. When there is nobody to scope to there is no key, so
 * nothing is written and nothing is read — signed out, the feature is simply off.
 *
 * @param form The form.
 * @param memberId The signed-in member's id.
 * @returns The storage key, or `undefined` when there is no member to scope it to.
 */
export const draftKeyFor = (form: DraftForm, memberId: GuidLike): string | undefined => {
    const scope = draftScopeFor(memberId);
    if (scope.length === 0) return undefined;
    return `${draftKeyPrefix}:v${draftSchemaVersion}:${scope}:${form}`;
};

/**
 * Whether a field name is one that must never be written down.
 *
 * @param name The field name.
 * @param alsoExclude Field names this particular form excludes as well.
 * @returns True when the value must be dropped.
 */
export const isExcludedField = (name: string, alsoExclude: readonly string[] = []): boolean => {
    const lowered = name.toLowerCase();
    return (
        neverPersistedFields.includes(lowered) ||
        alsoExclude.some(excluded => excluded.toLowerCase() === lowered)
    );
};

/**
 * A form's values reduced to what may be written down.
 *
 * Drops every excluded field and everything that is not a primitive, so a caller may hand over its
 * whole state object — including a `Guid`, a callback or a nested selection — without having to be
 * careful. Being careful is the thing that stops happening.
 *
 * @param values Anything the form is holding.
 * @param alsoExclude Field names this form excludes on top of {@link neverPersistedFields}.
 * @returns Only the storable, non-secret values.
 */
export const storableValues = (values: object, alsoExclude: readonly string[] = []): DraftValues => {
    const storable: Record<string, DraftValue> = {};

    // `object` rather than an index-signature type, so a call site may hand over its own `TaskDraft`
    // or `ScheduleDraft` interface. An interface without an index signature is not assignable to
    // `Record<string, unknown>`, and the alternative — an index signature on every draft interface —
    // would loosen five feature types to satisfy one utility.
    for (const [name, value] of Object.entries(values as Record<string, unknown>)) {
        if (isExcludedField(name, alsoExclude)) continue;
        if (typeof value === 'string' || typeof value === 'boolean') {
            storable[name] = value;
            continue;
        }
        // Not `typeof value === 'number'` alone: NaN and Infinity both pass that and both come back
        // out of JSON as null, which decodes to a dropped field one session later rather than now.
        if (typeof value === 'number' && Number.isFinite(value)) storable[name] = value;
    }

    return storable;
};

/**
 * Whether a draft holds anything a person actually put there.
 *
 * A form that was opened, looked at and left is not a draft, and writing one down leaves a key for
 * every form the household ever glanced at — each of which then has to be restored, noticed, and
 * dismissed. Compared against the form's own starting values rather than against emptiness, because
 * "Oppdrag, unlocks at level 1, 10 experience" is what the chore form shows before anybody touches
 * it.
 *
 * @param values What the form is holding now.
 * @param initial What the form shows before anybody touches it.
 * @returns True when something differs from the starting point.
 */
export const holdsSomethingTyped = (values: DraftValues, initial: object = {}): boolean => {
    const starting = initial as Record<string, unknown>;
    return Object.entries(values).some(([name, value]) => {
        if (typeof value === 'string' && value.trim().length === 0) return false;
        return value !== starting[name];
    });
};

/** A draft as it sits in storage. */
export interface StoredDraft {
    /** The shape version this envelope was written by. */
    readonly version: number;
    /** Which form it belongs to. */
    readonly form: DraftForm;
    /** Whose it is — the second lock on the wrong-member rule. */
    readonly memberId: string;
    /** When it was written, in epoch milliseconds. */
    readonly savedAt: number;
    /** What was typed. */
    readonly values: DraftValues;
}

/**
 * A draft, ready to be written down.
 *
 * The member and the form go *inside* the envelope as well as into the key. The key is what makes
 * two members' drafts separate; the envelope is what makes a mis-read of the key visible instead of
 * silent, and it is the half that survives somebody changing the key format.
 *
 * @param form The form.
 * @param memberId The member who typed it.
 * @param values What they typed, already reduced by {@link storableValues}.
 * @param savedAtMs The moment it was written.
 * @returns The envelope, or `undefined` when there is no member to attribute it to.
 */
export const draftToStore = (
    form: DraftForm,
    memberId: GuidLike,
    values: DraftValues,
    savedAtMs: number
): StoredDraft | undefined => {
    const scope = draftScopeFor(memberId);
    if (scope.length === 0) return undefined;
    return { version: draftSchemaVersion, form, memberId: scope, savedAt: savedAtMs, values };
};

/** Everything the decoder has to agree with before it hands a draft back. */
export interface DraftExpectation {
    /** The form asking. */
    readonly form: DraftForm;
    /** The member asking. */
    readonly memberId: GuidLike;
    /** Now, in epoch milliseconds. */
    readonly nowMs: number;
    /** Field names this form excludes on top of {@link neverPersistedFields}. */
    readonly alsoExclude?: readonly string[];
}

/**
 * Whether a draft written at one moment is still worth restoring at another.
 *
 * Three ways to answer no, and the second is the one that is easy to leave out: a draft stamped in
 * the *future* is not a fresh draft, it is a tablet whose clock was wrong when it was written and
 * has since been corrected. Left unhandled it never expires.
 *
 * @param savedAtMs When it was written.
 * @param nowMs Now.
 * @returns True when it is still wanted.
 */
export const isDraftStillWanted = (savedAtMs: number, nowMs: number): boolean => {
    if (!Number.isFinite(savedAtMs) || !Number.isFinite(nowMs)) return false;
    if (savedAtMs > nowMs) return false;
    return nowMs - savedAtMs < draftLifetimeMs;
};

/**
 * What a stored draft amounts to for the member and form asking for it.
 *
 * Refuses, by returning `undefined`, on every one of: unreadable text, a different shape version, a
 * different form, **a different member**, a missing or impossible timestamp, and age. Everything it
 * does hand back has been through {@link storableValues} a second time, so a secret written by an
 * older build never reaches a field.
 *
 * @param raw What came out of storage, or nothing.
 * @param expected Who is asking, for what, and when.
 * @returns The values, or `undefined` when there is nothing here for this caller.
 */
export const draftFromStore = (
    raw: string | undefined,
    expected: DraftExpectation
): DraftValues | undefined => {
    if (!raw) return undefined;

    const scope = draftScopeFor(expected.memberId);
    if (scope.length === 0) return undefined;

    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        // Storage is shared with every other tab, extension and past version of this app. Anything
        // that is not our envelope is somebody else's business, and never an exception in a form.
        return undefined;
    }

    // `!parsed` rather than a comparison against the literal — `eslint-plugin-no-null` bans that
    // spelling, and `JSON.parse('null')` is an object as far as `typeof` is concerned.
    if (typeof parsed !== 'object' || !parsed) return undefined;
    const envelope = parsed as Partial<StoredDraft>;

    if (envelope.version !== draftSchemaVersion) return undefined;
    if (envelope.form !== expected.form) return undefined;
    // The second lock. The key already scopes the draft; this catches a key format somebody
    // "simplified" and a value copied between profiles, neither of which the key can see.
    if (draftScopeFor(envelope.memberId) !== scope) return undefined;
    if (typeof envelope.savedAt !== 'number') return undefined;
    if (!isDraftStillWanted(envelope.savedAt, expected.nowMs)) return undefined;
    if (typeof envelope.values !== 'object' || !envelope.values) return undefined;

    return storableValues(
        envelope.values as Readonly<Record<string, unknown>>,
        expected.alsoExclude
    );
};

/**
 * A form's starting values with a restored draft laid over the top.
 *
 * Only keys the form already has are taken, and only when the stored value is the same *kind* of
 * thing the form expects. A draft written before a field changed from a string to a number would
 * otherwise put a string into a number field, which type-checks — the value came out of JSON — and
 * then renders wrong.
 *
 * @param initial What the form shows before anybody touches it.
 * @param stored A restored draft, or nothing.
 * @returns The values the form should open with.
 */
export const draftLaidOver = <T extends object>(initial: T, stored: DraftValues | undefined): T => {
    if (!stored) return initial;

    const starting = initial as Readonly<Record<string, unknown>>;
    const merged: Record<string, unknown> = { ...starting };

    for (const [name, value] of Object.entries(stored)) {
        if (!Object.prototype.hasOwnProperty.call(starting, name)) continue;
        if (typeof starting[name] !== typeof value) continue;
        merged[name] = value;
    }

    return merged as T;
};

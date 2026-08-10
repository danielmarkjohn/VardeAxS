/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The unset `Guid`, once, for the whole frontend.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * **The backend never sends `null` for a `Guid`.** An unset one is `Guid.Empty`, and it crosses the
 * wire as the all-zero string. Five modules had each written that string out for themselves —
 * `unsetMemberId` in Household, `emptyGuid` in Calendar, `unsetGuid` in Kitchen, `emptyOwner` in
 * Planning, `unsetChoreId` in Routines — under five names, which is worse than five copies of one
 * name: a reader cannot tell by looking whether two of them mean the same thing.
 *
 * ⚠ **What the sentinel MEANS is not shared, and must not be.** It is an absence in one place and a
 * statement in another: a chore assigned to nobody is available to anyone, while a calendar entry
 * owned by nobody belongs to the *household* and `CALENDAR.md` is explicit that drawing it as
 * ownerless quietly demotes it. Only the value and the comparison live here; every module keeps its
 * own reading of what the value says.
 *
 * ⚠ **Never compare two ids with `===` on the values themselves.** A deserialized `Guid` is an
 * object, and two objects for the same id are different objects. Go through {@link guidKey}.
 *
 * Like `Locales/dates.ts`, this module carries **no runtime import at all**, so a pure
 * `<Name>State.ts` can re-export it without pulling anything into spec loading.
 */

/** Anything that might arrive in a `Guid`-typed field. */
export type GuidLike = { toString(): string } | string | null | undefined;

/** The unset `Guid`, in the only form that survives a round trip through JSON. */
export const unsetGuid = '00000000-0000-0000-0000-000000000000';

/**
 * A `Guid` as the string every lookup, comparison and React key is keyed on.
 *
 * Lower-cased, so two spellings of one id cannot become two entries in a map.
 *
 * @param value The id.
 * @returns The id as a comparable string, or an empty string when there was nothing there.
 */
export const guidKey = (value: GuidLike): string => (value ?? '').toString().toLowerCase();

/**
 * Whether an id field holds the backend's "nobody" sentinel.
 *
 * Nothing at all counts as unset too. A field that never arrived and a field explicitly set to
 * `Guid.Empty` are the same question to every caller of this — *is there an id here* — and treating
 * them differently only ever produces a screen that renders a blank where it meant to say "anyone".
 *
 * @param value The id.
 * @returns True when the id is unset.
 */
export const isUnsetGuid = (value: GuidLike): boolean => {
    const key = guidKey(value);
    return key.length === 0 || key === unsetGuid;
};

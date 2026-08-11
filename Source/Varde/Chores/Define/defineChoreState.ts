import { ChoreKind } from '../ChoreKind';
import { canPay } from '../Catalog/choresPageState';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * What a chore is worth, worked out from roughly how long it takes.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * A parent hand-authors the whole reward ladder, which means adjudicating *"what is emptying the
 * dishwasher worth?"* from nothing, every single time they define a chore. This turns that question
 * into one a person can actually answer — *roughly how long does it take?* — and suggests a price.
 *
 * ⚠ **The minutes are never stored. Not on the command, not on the event, not on the read model, not
 * in the generated proxy.** They exist for the length of one form and are then gone, and that is the
 * feature rather than a limitation.
 *
 * A stored estimate is one caller away from *"this should have taken ten minutes"* — a standard the
 * work is measured against, and then the person is. `Planning/design/NEURODIVERGENCE.md` §4.12 is
 * about exactly this: *"easy"* stops being a description and becomes an evaluation of the reader the
 * moment they find it hard. A number on a child's card saying how long her chore ought to take is
 * that sentence with a stopwatch attached, and there is no version of it that is kind.
 *
 * So: a pure function, feeding one field's initial value on one adult's form, and nothing else. If a
 * future change finds itself adding a field to `ChoreDefined`, the design has gone wrong rather than
 * the model being short of a field.
 *
 * ⚠ No value import from `Components` in this file. See `amendChoreState.ts` for what that costs.
 */

/**
 * What a minute of a chore is worth, in whole kroner.
 *
 * One krone a minute, and it is calibrated rather than picked: it reproduces the household's own
 * published ladder exactly. `UnlockLadder` names four rungs as guidance for whoever writes the
 * chores — sortere sokker around 5 kr, støvsuge stua around 10, vaske bilen around 15, helgevask av
 * badet around 25 — and the seeded catalogue in `Development/SeedContent.cs` prices all four at
 * those numbers. Sorting socks is about five minutes of work, vacuuming the living room about ten,
 * washing the car about fifteen, the weekend bathroom about twenty-five. The rate that fits all four
 * is 1.
 *
 * The instructive exception is the chore this feature was asked for: «Tømme oppvaskmaskinen» is
 * about five minutes and the household priced it at 10 kr, twice the rate. That is why this is a
 * suggestion sitting in an editable field rather than a computation — the ladder is a household's
 * judgement about what work is worth to *them*, and a chore that is short and genuinely disliked is
 * worth more than its minutes. The calculator exists to stop a parent starting from a blank field,
 * not to settle the question for them.
 *
 * Changing this number changes what is suggested for every future chore and nothing that already
 * exists, because nothing derived from it is stored.
 */
export const kronerPerMinute = 1;

/**
 * The longest a single chore is taken to be, in minutes.
 *
 * Two hours, which is well past anything in this household's catalogue — the longest chore on the
 * seeded board is the weekend bathroom at roughly twenty-five minutes. It bounds the stepper so a
 * mis-typed `600` cannot suggest a price the server would then refuse, and it is deliberately
 * generous rather than tight: a parent who thinks a job takes ninety minutes is describing a real
 * job, and the form has no business arguing with them about it.
 */
export const longestChoreInMinutes = 120;

/**
 * The most a single chore may ever pay.
 *
 * Mirrors `DefineValidator.MaximumReward`, and only to clamp the suggestion — the server still owns
 * the rule and says so in the household's language. A suggestion the server would refuse is worse
 * than no suggestion, because the parent did not type it.
 */
export const maximumSuggestedReward = 500;

/**
 * What a chore taking roughly this long is worth, in whole kroner.
 *
 * ⚠ **Undefined rather than zero when there is no suggestion to make**, and the two cases it covers
 * are different in kind. A Plikt can never carry money, so a price for one is not a small number —
 * it is a category error, and returning 0 would put a zero in a box the form does not even draw. An
 * unusable minute count is simply an unanswered question, and an unanswered question must not fill
 * the reward field with anything at all. Both answer "no suggestion", and a caller that has to
 * branch on `undefined` cannot silently write either of them into the command.
 *
 * Whole kroner, rounded rather than truncated. `RewardAmount` is an `int` and "3.75 kr" is not a
 * thing anyone can hand a seven-year-old; rounding down would also make every suggestion quietly
 * mean rather than merely wrong.
 *
 * @param kind Whether the chore is a duty or a paid job.
 * @param minutes Roughly how long the chore takes.
 * @returns The suggested reward in whole kroner, or undefined when there is no suggestion to make.
 */
export const suggestedReward = (kind: ChoreKind, minutes: number): number | undefined => {
    if (!canPay(kind)) return undefined;
    if (!Number.isFinite(minutes) || minutes <= 0) return undefined;

    const capped = Math.min(minutes, longestChoreInMinutes);
    return Math.min(Math.round(capped * kronerPerMinute), maximumSuggestedReward);
};

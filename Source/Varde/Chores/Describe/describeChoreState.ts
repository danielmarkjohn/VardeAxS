/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for describing a chore.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Structural inputs rather than the generated `ChoreDescription` class, so a spec can build a plain
 * object without a `Guid` or the Arc runtime. The read model satisfies these shapes, so the page
 * hands its rows straight in.
 *
 * ⚠ No value import from the `Components` barrel in here, and none may be added. The barrel reaches
 * `primereact/dropdown` as a directory import that Node's ES resolver rejects under Vitest, so a
 * single one would stop every spec file importing this module from loading at all — not fail, stop
 * loading, and disappear from the totals rather than the failure list.
 */

/**
 * The most steps a chore may hold.
 *
 * Mirrors `ChoreSteps.Most`, and only to decide when the form stops offering another empty row.
 * The rule itself lives in `DescribeValidator` on the server, is enforced there, and is what
 * actually refuses a sixth — this is an affordance, not the rule.
 */
export const mostSteps = 5;

/** A chore's description, as the form reads one. */
export interface ChoreDescriptionLike {
    /** The one physical action that starts it. Empty when nobody has written one. */
    readonly firstMove: string;
    /** The order it goes in. Empty is the normal case. */
    readonly steps: readonly string[];
    /** What the finished state looks like. Empty when nobody has written one. */
    readonly doneLooksLike: string;
    /** Why the chore exists. Empty when nobody has written one. */
    readonly whyItMatters: string;
}

/** Everything the describe form holds, as plain values. */
export interface DescriptionDraft {
    /** The one physical action that starts it. */
    readonly firstMove: string;
    /** What the finished state looks like. */
    readonly doneLooksLike: string;
    /** Why the chore exists. */
    readonly whyItMatters: string;
}

/** What the form shows for a chore nobody has described. */
export const emptyDraft: DescriptionDraft = {
    firstMove: '',
    doneLooksLike: '',
    whyItMatters: '',
};

/**
 * What the three prose fields open with.
 *
 * ⚠ The form MUST open holding whatever is already stored, and this is why. `Describe` replaces all
 * four fields at once — that is what keeps the chore's description a read rather than a fold — so a
 * form that opened empty would send four empty fields the moment a parent came back only to reword
 * the reason, silently deleting the steps and the first move on the way past. The absence would show
 * up on a child's card, days later, with nothing anywhere to explain it.
 *
 * @param description What the chore currently says, or undefined when nobody has described it.
 * @returns The values the three prose fields start at.
 */
export const openingDraft = (description?: ChoreDescriptionLike): DescriptionDraft =>
    description === undefined
        ? emptyDraft
        : {
              firstMove: description.firstMove,
              doneLooksLike: description.doneLooksLike,
              whyItMatters: description.whyItMatters,
          };

/**
 * The step rows the form draws: what is stored, plus one empty row while there is room for another.
 *
 * The trailing empty row is the whole "add a step" affordance — there is no button. A parent types
 * into the blank line and another blank line appears under it, which is how a list on paper works
 * and costs no explanation. At {@link mostSteps} the blank row stops being offered, so the cap is
 * felt as "there is nowhere left to type" rather than met as a refusal after the work is done.
 *
 * @param steps The steps as stored.
 * @returns The rows to draw, in order.
 */
export const stepRows = (steps: readonly string[]): string[] =>
    steps.length >= mostSteps ? [...steps] : [...steps, ''];

/**
 * The rows with one of them rewritten.
 * @param rows The rows as drawn.
 * @param index Which row was typed into.
 * @param value What it now says.
 * @returns The rows, with a fresh empty one when the last row has just been filled.
 */
export const stepChanged = (rows: readonly string[], index: number, value: string): string[] =>
    stepRows(dropTrailingBlanks(rows.map((row, at) => (at === index ? value : row))));

/**
 * The rows with one taken out.
 * @param rows The rows as drawn.
 * @param index Which row to remove.
 * @returns The remaining rows, with an empty one on the end again.
 */
export const stepRemoved = (rows: readonly string[], index: number): string[] =>
    stepRows(dropTrailingBlanks(rows.filter((_, at) => at !== index)));

/**
 * What the command is sent.
 *
 * Blanks are dropped rather than sent, and a blank in the MIDDLE is dropped too. The server refuses
 * an empty step, and it is right to — a blank line on a card reads as a step somebody forgot to
 * write. But the empty row the form always offers is not a mistake a parent made, so the form must
 * not hand it over and then relay a refusal for it.
 *
 * @param rows The rows as drawn.
 * @returns The steps to send, trimmed and in order.
 */
export const stepsToSend = (rows: readonly string[]): string[] =>
    rows.map(row => row.trim()).filter(row => row.length > 0);

/**
 * Whether a chore says anything at all yet.
 *
 * Decides one word on one button in front of one parent — *Describe* or *Edit* — and is deliberately
 * nothing more. There is no count of described chores anywhere, and there must not be: that number
 * is a completeness score for a parent, measured by an app, against a job nobody set them.
 *
 * @param description What the chore currently says, or undefined.
 * @returns True when at least one field carries something.
 */
export const saysAnything = (description?: ChoreDescriptionLike): boolean =>
    description !== undefined &&
    (description.firstMove.length > 0 ||
        description.doneLooksLike.length > 0 ||
        description.whyItMatters.length > 0 ||
        description.steps.length > 0);

/** Trailing blanks are an artefact of the row the form always offers, never something typed. */
const dropTrailingBlanks = (rows: readonly string[]): string[] => {
    const kept = [...rows];
    while (kept.length > 0 && kept[kept.length - 1].trim().length === 0) kept.pop();
    return kept;
};

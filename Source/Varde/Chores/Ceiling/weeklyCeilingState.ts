/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the weekly ceiling note.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Every decision about what the total *means* lives here: whether there is anything worth saying,
 * whether the second figure says something the first does not, and what a figure that has not
 * arrived yet counts as. The arithmetic itself is on the server and stays there — the browser never
 * reproduces a money rule.
 *
 * ⚠ The generated query hands out `{} as any` as its default value, so every field is `undefined`
 * until the first answer lands. That is not a hypothetical: it is the first frame of every render of
 * this note, and reading `now` straight out of it puts `NaN kr` on a parent's screen. Coercion
 * happens once, here, rather than at each place a figure is drawn.
 *
 * ⚠ No value import from the `Components` barrel in here, and none may be added. The barrel reaches
 * `primereact/dropdown` as a directory import that Node's ES resolver rejects under Vitest, so a
 * single one would stop every spec file importing this module from loading at all — not fail, stop
 * loading, and vanish from the totals rather than appear in the failure list.
 *
 * ⚠ There is deliberately nothing here that breaks the figure down by member, and nothing may be
 * added. The server does not send one, which is the structural half of the guarantee; this comment
 * is the half that stops somebody deriving one from two queries. A per-member view of what each
 * person could earn is a baseline, and a baseline is what a deviation gets measured from.
 */

/** The ceiling as the note reads it. Structural, so a spec needs no Arc runtime. */
export interface WeeklyCeilingLike {
    /** Kroner a week the board can pay at the levels the household stands at today. */
    readonly now?: number;
    /** Kroner a week the same board can pay once everything on it has been unlocked. */
    readonly whenFullyUnlocked?: number;
    /** How many published chores are behind {@link now}. */
    readonly payingChores?: number;
    /** How many published paid chores nobody can reach yet. */
    readonly lockedChores?: number;
}

/** What the note draws, already decided. */
export interface CeilingNote {
    /** Kroner a week, at today's levels. Whole kroner, never negative. */
    readonly now: number;
    /** Kroner a week once everything is unlocked. Never below {@link now}. */
    readonly whenFullyUnlocked: number;
    /** How many paid chores nobody can reach yet. */
    readonly lockedChores: number;
    /** Whether the board carries any money at all. */
    readonly paysAnything: boolean;
    /** Whether the second figure is worth drawing beside the first. */
    readonly growsFurther: boolean;
    /** Whether the note should stay off the screen entirely for now. */
    readonly isWaiting: boolean;
}

/**
 * Reads the ceiling the server sent.
 *
 * @param ceiling What the query answered, or undefined before it has.
 * @param isLoading Whether the query is still out.
 * @returns The figures to draw and whether to draw them.
 */
export const readCeiling = (
    ceiling: WeeklyCeilingLike | undefined,
    isLoading: boolean
): CeilingNote => {
    const now = kroner(ceiling?.now);
    const whenFullyUnlocked = Math.max(now, kroner(ceiling?.whenFullyUnlocked));
    const paysAnything = whenFullyUnlocked > 0;

    return {
        now,
        whenFullyUnlocked,
        lockedChores: kroner(ceiling?.lockedChores),
        paysAnything,
        growsFurther: whenFullyUnlocked > now,

        /*
         * Nothing is drawn while the first answer is still out, rather than a zero that corrects
         * itself a frame later. A ceiling flicking from 0 to 240 is the one animation this note must
         * never perform: the wrong number is the reassuring one, and it is on screen exactly long
         * enough to be read.
         */
        isWaiting: isLoading && !paysAnything,
    };
};

/*
 * Whole kroner, never negative, never NaN.
 *
 * `RewardAmount` is an int on the server and a negative one cannot be defined, so this guards the
 * wire rather than the domain — an absent field, a null that survived serialization, a figure from a
 * proxy that has not caught up. Clamping to zero is right for all three: the honest reading of "no
 * answer" is that the board has not told us it can pay anything.
 */
const kroner = (value: number | undefined): number =>
    typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0;

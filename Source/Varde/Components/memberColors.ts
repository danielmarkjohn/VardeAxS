/**
 * Per-member identity colours.
 *
 * Every household member owns one hue. It is how a seven-year-old finds her own
 * row on a board she cannot fully read yet, and it is the through-line between
 * the sign-in picker, the board, the payout queue and the leaderboard.
 *
 * ── Colour-blindness ─────────────────────────────────────────────────────────
 * The eight hues are adapted from the Okabe–Ito palette, which is designed to
 * stay mutually distinguishable under protanopia, deuteranopia and tritanopia.
 * Two further rules keep this honest:
 *
 *   1. Colour is NEVER the only signal. A member is always drawn as
 *      avatar + name + colour. Remove the colour and the UI still works; that is
 *      the test.
 *   2. Adjacent hues in the list differ in lightness as well as hue, so a
 *      greyscale print of the board still separates them.
 *
 * ── Why a static lookup map and not a template literal ───────────────────────
 * Tailwind collects class names by scanning source with a regex at build time.
 * `` `bg-home-member-${key}-fill` `` is never emitted into the stylesheet, even
 * though the element inspector will happily show it applied. Every class string
 * below is therefore written out in full.
 */

/** The identity colours a household member can be given. */
export type MemberColor =
    | 'sky'
    | 'grass'
    | 'sun'
    | 'flame'
    | 'ocean'
    | 'berry'
    | 'plum'
    | 'honey';

/**
 * The colours in assignment order. An administrator adding the fourth member
 * gets `flame` suggested, so a household never accidentally ends up with two
 * blues before it has used the four most separable hues.
 */
export const memberColors: readonly MemberColor[] = [
    'sky',
    'grass',
    'sun',
    'flame',
    'ocean',
    'berry',
    'plum',
    'honey',
] as const;

/** Human-readable colour names, for the admin picker. */
export const memberColorLabels: Record<MemberColor, string> = {
    sky: 'Sky',
    grass: 'Grass',
    sun: 'Sun',
    flame: 'Flame',
    ocean: 'Ocean',
    berry: 'Berry',
    plum: 'Plum',
    honey: 'Honey',
};

/** The token roles each member colour exposes. */
export interface MemberColorClasses {
    /** Solid fill — avatar ring, selected chip, board column header. */
    fill: string;
    /** Text/icon colour to use ON the solid fill. */
    on: string;
    /** The hue as text on canvas or surface. */
    ink: string;
    /** Tinted background — row highlight, soft badge. */
    soft: string;
    /** Border in the member's hue. */
    border: string;
    /** Ring in the member's hue — the avatar halo. */
    ring: string;
}

/** Full class strings per colour and role. Static so Tailwind can see them. */
export const memberColorClasses: Record<MemberColor, MemberColorClasses> = {
    sky: {
        fill: 'bg-home-member-sky-fill',
        on: 'text-home-member-sky-on',
        ink: 'text-home-member-sky-ink',
        soft: 'bg-home-member-sky-soft',
        border: 'border-home-member-sky-fill',
        ring: 'ring-home-member-sky-fill',
    },
    grass: {
        fill: 'bg-home-member-grass-fill',
        on: 'text-home-member-grass-on',
        ink: 'text-home-member-grass-ink',
        soft: 'bg-home-member-grass-soft',
        border: 'border-home-member-grass-fill',
        ring: 'ring-home-member-grass-fill',
    },
    sun: {
        fill: 'bg-home-member-sun-fill',
        on: 'text-home-member-sun-on',
        ink: 'text-home-member-sun-ink',
        soft: 'bg-home-member-sun-soft',
        border: 'border-home-member-sun-fill',
        ring: 'ring-home-member-sun-fill',
    },
    flame: {
        fill: 'bg-home-member-flame-fill',
        on: 'text-home-member-flame-on',
        ink: 'text-home-member-flame-ink',
        soft: 'bg-home-member-flame-soft',
        border: 'border-home-member-flame-fill',
        ring: 'ring-home-member-flame-fill',
    },
    ocean: {
        fill: 'bg-home-member-ocean-fill',
        on: 'text-home-member-ocean-on',
        ink: 'text-home-member-ocean-ink',
        soft: 'bg-home-member-ocean-soft',
        border: 'border-home-member-ocean-fill',
        ring: 'ring-home-member-ocean-fill',
    },
    berry: {
        fill: 'bg-home-member-berry-fill',
        on: 'text-home-member-berry-on',
        ink: 'text-home-member-berry-ink',
        soft: 'bg-home-member-berry-soft',
        border: 'border-home-member-berry-fill',
        ring: 'ring-home-member-berry-fill',
    },
    plum: {
        fill: 'bg-home-member-plum-fill',
        on: 'text-home-member-plum-on',
        ink: 'text-home-member-plum-ink',
        soft: 'bg-home-member-plum-soft',
        border: 'border-home-member-plum-fill',
        ring: 'ring-home-member-plum-fill',
    },
    honey: {
        fill: 'bg-home-member-honey-fill',
        on: 'text-home-member-honey-on',
        ink: 'text-home-member-honey-ink',
        soft: 'bg-home-member-honey-soft',
        border: 'border-home-member-honey-fill',
        ring: 'ring-home-member-honey-fill',
    },
};

/** Narrows an arbitrary string to a {@link MemberColor}. */
export const isMemberColor = (value: string | null | undefined): value is MemberColor =>
    typeof value === 'string' && (memberColors as readonly string[]).includes(value);

/**
 * A stable colour for a member who has not been given one explicitly.
 *
 * Deterministic on the member's id, so the colour survives a page reload, a
 * different device and a re-ordered member list — a child who learns "I am the
 * green one" must never arrive at the tablet and find she is the purple one.
 */
export const memberColorFor = (seed: string): MemberColor => {
    let hash = 0;
    for (let index = 0; index < seed.length; index++) {
        hash = (hash * 31 + seed.charCodeAt(index)) & 0xffff;
    }
    return memberColors[hash % memberColors.length];
};

/** Resolves an optional stored colour to a concrete one, falling back to the seed. */
export const resolveMemberColor = (
    color: MemberColor | string | null | undefined,
    seed: string
): MemberColor => (isMemberColor(color) ? color : memberColorFor(seed));

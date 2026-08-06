/**
 * Shared Tailwind class-name constants.
 *
 * Keep this file SMALL. A constant earns its place only when it is used in two
 * or more components (or replaces an inline string over ~120 characters), is
 * written entirely in HomeApp tokens, and carries a one-line purpose comment.
 * Anything larger than a class string should be a React component instead.
 *
 * Never use `@apply` to achieve the same thing — it moves styling out of the
 * component, grows the stylesheet, and hides utility conflicts from `cn()`.
 */

/** Colour/shadow transition at the interaction-feedback speed. */
export const transitionFast =
    'transition-[background-color,border-color,color,box-shadow] duration-[var(--home-duration-fast)] ease-home-out';

/** Default component motion — used where transform or size also moves. */
export const transitionBase =
    'transition-[background-color,border-color,color,box-shadow,transform] duration-[var(--home-duration-base)] ease-home-out';

/**
 * Physical press feedback. Applied to everything a child taps.
 *
 * The scale is what makes a tap feel acknowledged on a tablet that has no haptic
 * motor, and it is deliberately the same on every control so "it moved" always
 * means the same thing.
 */
export const pressable =
    'cursor-pointer select-none active:scale-[0.97] active:brightness-[0.97] transition-transform duration-[var(--home-duration-instant)] ease-home-out';

/** Card-like surface: white panel, soft border, chunky radius. */
export const cardSurface =
    'bg-home-surface border border-home-border-subtle rounded-home-xl shadow-home-card';

/** Uppercase caption above a form field or in a key/value row. Parent surfaces only. */
export const fieldLabel =
    'text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary';

/** Supporting text under a field — hints, units, validation help. */
export const helperText = 'text-home-body-s text-home-text-tertiary';

/** Validation failure text under a field. */
export const errorText = 'text-home-body-s font-medium text-home-overdue-ink';

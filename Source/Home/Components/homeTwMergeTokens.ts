/**
 * HomeApp's custom Tailwind token names, grouped the way `tailwind-merge` needs
 * them. Consumed by `cn.ts`.
 *
 * ── Why this file has to exist ───────────────────────────────────────────────
 * `tailwind-merge` classifies a class by pattern, not by reading our theme. Two
 * of our token families collide with a *different* utility group under its
 * default configuration, and the failure is silent:
 *
 *   • `text-home-body` (a SIZE) looks exactly like `text-home-text-primary`
 *     (a COLOR). Left alone, tailwind-merge puts both in `text-color`, decides
 *     they conflict, and drops whichever came first. `cn('text-home-text-inverse',
 *     'text-home-body')` then renders a button with no text colour at all —
 *     white-on-white on a primary fill.
 *   • `shadow-home-md` looks like a shadow *colour*, so `shadow-none` never
 *     clears it and a "flat" variant keeps its drop shadow.
 *
 * Registering the names in the correct groups keeps each family in its own
 * bucket, so merges behave. The lists mirror `DesignSystem/tokens.css`, which is
 * the source of truth — `cn()` runs in the browser and cannot read the CSS.
 * Keep them in step when a token is added or removed.
 */

/**
 * `--text-home-*` type-scale tokens (each generates a `text-home-<name>`
 * utility). Registered in the `font-size` group so they are never mistaken for
 * the `text-home-*` colour utilities.
 */
export const homeFontSizeTokens = [
    'home-caption',
    'home-body-s',
    'home-body',
    'home-body-l',
    'home-title-s',
    'home-title-m',
    'home-title-l',
    'home-display',
    'home-hero',
    'home-numeral',
];

/**
 * `--shadow-home-*` tokens (each generates a `shadow-home-<name>` utility).
 * Registered in the `shadow` (box-shadow) group so `shadow-none` and the
 * standard shadows can override them.
 */
export const homeShadowTokens = [
    'home-xs',
    'home-sm',
    'home-md',
    'home-lg',
    'home-xl',
    'home-card',
    'home-pop',
    'home-inset',
];

/**
 * `--radius-home-*` tokens (each generates a `rounded-home-<name>` utility).
 * Registered so `rounded-home-lg` and `rounded-home-pill` dedupe against each
 * other when a caller overrides a component's default radius.
 */
export const homeRadiusTokens = [
    'home-sm',
    'home-md',
    'home-lg',
    'home-xl',
    'home-2xl',
    'home-pill',
];

/**
 * `--spacing-*` tokens (each generates `h-`, `w-`, `size-`, `min-h-`, `min-w-`,
 * `p-`, `gap-` … utilities). Registered for the dimension groups so a caller can
 * override a component's built-in touch-target floor — e.g. bumping a Button
 * from `min-h-tap` to `min-h-tap-kiosk` — without both classes surviving.
 */
export const homeSpacingTokens = [
    'tap',
    'tap-child',
    'tap-kiosk',
    'chore-card',
    'chore-card-kiosk',
    'kiosk-gutter',
];

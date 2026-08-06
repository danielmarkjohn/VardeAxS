import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

import {
    homeFontSizeTokens,
    homeRadiusTokens,
    homeShadowTokens,
    homeSpacingTokens,
} from './homeTwMergeTokens';

/**
 * `tailwind-merge` configured for HomeApp's custom token families.
 *
 * See `homeTwMergeTokens.ts` for why each group is registered — in short, our
 * `text-home-*`, `shadow-home-*`, `rounded-home-*` and `*-tap*` tokens are
 * misclassified by the default config, and the resulting bugs (invisible button
 * labels, un-clearable shadows) are invisible in source review.
 */
const twMerge = extendTailwindMerge({
    extend: {
        classGroups: {
            'font-size': [{ text: homeFontSizeTokens }],
            shadow: [{ shadow: homeShadowTokens }],
            rounded: [{ rounded: homeRadiusTokens }],
            h: [{ h: homeSpacingTokens }],
            w: [{ w: homeSpacingTokens }],
            size: [{ size: homeSpacingTokens }],
            'min-h': [{ 'min-h': homeSpacingTokens }],
            'min-w': [{ 'min-w': homeSpacingTokens }],
        },
    },
});

/**
 * Merges class names, resolving conditional values (via `clsx`) and Tailwind
 * utility conflicts (via `tailwind-merge`).
 *
 * Use it for: conditional classes, merging a component's base string with a
 * caller's `className`, and anything that can be `undefined | null | false`.
 * A fully static string needs no `cn()` — write it as a plain literal.
 *
 * Never build a class name by string interpolation: Tailwind scans source with
 * a regex at build time and an interpolated class is simply never emitted, even
 * though the element inspector will show it applied.
 */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));

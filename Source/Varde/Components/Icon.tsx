import type { ReactNode, SVGProps } from 'react';

import { cn } from './cn';

/**
 * The icon set.
 *
 * Icons are load-bearing here rather than decorative: the primary user cannot
 * yet read fluently, so almost every label in a child surface is icon-first with
 * the word underneath. That also makes them the redundant channel that keeps the
 * status colours colour-blind-safe — `done` is a tick as well as green, `overdue`
 * is a bell as well as orange.
 *
 * Hand-authored inline SVG rather than an icon font: an icon font renders as
 * tofu until it loads, which on a cold-booted wall tablet is exactly the moment
 * a child is looking at it, and it cannot be individually tree-shaken.
 */
export type IconName =
    | 'check'
    | 'check-circle'
    | 'circle'
    | 'clock'
    | 'lock'
    | 'flame'
    | 'coin'
    | 'star'
    | 'trophy'
    | 'sparkle'
    | 'plus'
    | 'minus'
    | 'x'
    | 'chevron-left'
    | 'chevron-right'
    | 'chevron-down'
    | 'backspace'
    | 'settings'
    | 'users'
    | 'house'
    | 'list'
    | 'wallet'
    | 'calendar'
    | 'sun'
    | 'moon'
    | 'arrow-right'
    | 'bell'
    | 'pencil'
    | 'trash'
    | 'hand-coins'
    | 'utensils'
    | 'basket'
    | 'repeat'
    | 'map-pin'
    | 'undo'
    | 'inbox'
    | 'bell-off'
    | 'grip'
    | 'wrench'
    | 'hammer'
    | 'box'
    | 'anchor'
    | 'wifi-off'
    | 'speaker';

/**
 * Path geometry per icon, drawn on a 24×24 grid with a 2 px stroke so it stays
 * legible at the sizes a child surface uses (28–48 px).
 */
const paths: Record<IconName, ReactNode> = {
    'check': <path d='M4.5 12.5 9.5 17.5 19.5 6.5' />,
    'check-circle': (
        <>
            <circle cx='12' cy='12' r='9' />
            <path d='M8 12.3 11 15.3 16.2 9' />
        </>
    ),
    'circle': <circle cx='12' cy='12' r='9' />,
    'clock': (
        <>
            <circle cx='12' cy='12' r='9' />
            <path d='M12 7v5.2l3.4 2' />
        </>
    ),
    'lock': (
        <>
            <rect x='4.5' y='10.5' width='15' height='9.5' rx='2.5' />
            <path d='M8 10.5V8a4 4 0 0 1 8 0v2.5' />
        </>
    ),
    'flame': (
        <>
            <path d='M12 3c.6 3.2 3 4.2 4.4 6.5A6.6 6.6 0 0 1 12 21a6.6 6.6 0 0 1-4.4-11.5C9 7.2 11.4 6.2 12 3Z' />
            <path d='M12 21a2.9 2.9 0 0 1-2-4.9c.6-.7 1.7-1.1 2-2.4.3 1.3 1.4 1.7 2 2.4A2.9 2.9 0 0 1 12 21Z' />
        </>
    ),
    'coin': (
        <>
            <circle cx='12' cy='12' r='9' />
            <path d='M12 7.2v9.6M14.6 9.4a2.9 2.9 0 0 0-2.6-1.3c-1.5 0-2.7.9-2.7 2s1 1.7 2.7 2.1c1.7.4 2.7.9 2.7 2s-1.2 2-2.7 2a2.9 2.9 0 0 1-2.6-1.3' />
        </>
    ),
    'star': <path d='m12 3.6 2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8Z' />,
    'trophy': (
        <>
            <path d='M7 4h10v5a5 5 0 0 1-10 0Z' />
            <path d='M7 6H4.5v1.5A3.5 3.5 0 0 0 8 11M17 6h2.5v1.5A3.5 3.5 0 0 1 16 11' />
            <path d='M12 14v3M8.5 20h7M9.5 20l.6-3h3.8l.6 3' />
        </>
    ),
    'sparkle': (
        <>
            <path d='M12 3.5 13.5 9 19 10.5 13.5 12 12 17.5 10.5 12 5 10.5 10.5 9Z' />
            <path d='M18 16.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7Z' />
        </>
    ),
    'plus': <path d='M12 5v14M5 12h14' />,
    'minus': <path d='M5 12h14' />,
    'x': <path d='M6 6l12 12M18 6 6 18' />,
    'chevron-left': <path d='M15 5 8 12l7 7' />,
    'chevron-right': <path d='m9 5 7 7-7 7' />,
    'chevron-down': <path d='m5 9 7 7 7-7' />,
    'backspace': (
        <>
            <path d='M9 5h9.5A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5H9L3 12Z' />
            <path d='m12 9.5 5 5M17 9.5l-5 5' />
        </>
    ),
    'settings': (
        <>
            <circle cx='12' cy='12' r='3' />
            <path d='M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5' />
        </>
    ),
    'users': (
        <>
            <circle cx='9' cy='8' r='3.4' />
            <path d='M2.8 20a6.2 6.2 0 0 1 12.4 0' />
            <path d='M16.5 5.2a3.4 3.4 0 0 1 0 6.6M17.5 14.4A6.2 6.2 0 0 1 21.2 20' />
        </>
    ),
    'house': (
        <>
            <path d='M3.5 10.8 12 4l8.5 6.8V20a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1Z' />
            <path d='M9.5 21v-6h5v6' />
        </>
    ),
    'list': <path d='M8.5 6.5h12M8.5 12h12M8.5 17.5h12M3.6 6.5h.01M3.6 12h.01M3.6 17.5h.01' />,
    'wallet': (
        <>
            <path d='M3.5 7.5A2.5 2.5 0 0 1 6 5h11a2 2 0 0 1 2 2v1' />
            <rect x='3.5' y='7.5' width='17' height='11.5' rx='2.5' />
            <circle cx='16' cy='13.2' r='1.3' />
        </>
    ),
    'calendar': (
        <>
            <rect x='3.5' y='5.5' width='17' height='15' rx='2.5' />
            <path d='M3.5 10h17M8 3.5v4M16 3.5v4' />
        </>
    ),
    'sun': (
        <>
            <circle cx='12' cy='12' r='4' />
            <path d='M12 2.5v2M12 19.5v2M21.5 12h-2M5 12H3M18.4 5.6 17 7M7 17l-1.4 1.4M18.4 18.4 17 17M7 7 5.6 5.6' />
        </>
    ),
    'moon': <path d='M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z' />,
    'arrow-right': <path d='M4 12h15M13 6l6 6-6 6' />,
    'bell': (
        <>
            <path d='M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z' />
            <path d='M10 19a2 2 0 0 0 4 0' />
        </>
    ),
    'pencil': (
        <>
            <path d='m4 20 .8-3.6L16.2 5a2.3 2.3 0 0 1 3.3 3.3L8.1 19.7Z' />
            <path d='m14.5 6.7 3.3 3.3' />
        </>
    ),
    'trash': (
        <>
            <path d='M4.5 7h15M9.5 7V4.8h5V7' />
            <path d='M6.5 7v12.2a1.8 1.8 0 0 0 1.8 1.8h7.4a1.8 1.8 0 0 0 1.8-1.8V7' />
            <path d='M10.2 11v6M13.8 11v6' />
        </>
    ),
    'hand-coins': (
        <>
            <circle cx='16.5' cy='6.5' r='3' />
            <path d='M2.8 15.5 6 12.6h4.4l2.6 1.4a1.4 1.4 0 0 1-.7 2.6h-2.6' />
            <path d='m6.6 19.4 3.8-1.1 6-2.6a1.5 1.5 0 0 1 1.8 2.3l-4.4 3.4H7.4Z' />
        </>
    ),
    'utensils': (
        <>
            <path d='M6.5 3v6.5a2.5 2.5 0 0 0 5 0V3M9 9.5V21' />
            <path d='M17.5 3c-1.7 1.2-2.5 3-2.5 5.2 0 1.7.8 2.8 2.5 3.3V21' />
        </>
    ),
    'basket': (
        <>
            <path d='m8 3.5-3 6M16 3.5l3 6' />
            <path d='M2.8 9.5h18.4l-1.7 8.6a2.2 2.2 0 0 1-2.2 1.9H6.7a2.2 2.2 0 0 1-2.2-1.9Z' />
            <path d='M9.5 13.2v3.2M14.5 13.2v3.2' />
        </>
    ),
    'repeat': (
        <>
            <path d='M4 9V7.5A2.5 2.5 0 0 1 6.5 5H18l-3-3M18 15v1.5a2.5 2.5 0 0 1-2.5 2.5H4l3 3' />
        </>
    ),
    'map-pin': (
        <>
            <path d='M12 21.5s7-5.9 7-11a7 7 0 1 0-14 0c0 5.1 7 11 7 11Z' />
            <circle cx='12' cy='10.2' r='2.7' />
        </>
    ),
    'undo': (
        <>
            <path d='M4 8.5h9.5a5.5 5.5 0 0 1 0 11H8' />
            <path d='m8 4.5-4 4 4 4' />
        </>
    ),
    'inbox': (
        <>
            <rect x='3.5' y='4.5' width='17' height='15' rx='2.5' />
            <path d='M3.5 13.5h4l1.4 2.4h6.2l1.4-2.4h4' />
        </>
    ),
    'bell-off': (
        <>
            <path d='M8.6 5.1A6 6 0 0 1 18 10c0 4 1.5 5.5 1.5 5.5H9' />
            <path d='M6.2 8.4A6.8 6.8 0 0 0 6 10c0 4-1.5 5.5-1.5 5.5h1.8' />
            <path d='M10 19a2 2 0 0 0 4 0' />
            <path d='M3.5 3.5 20.5 20.5' />
        </>
    ),
    'grip': (
        <>
            <circle cx='9' cy='6' r='1.1' />
            <circle cx='15' cy='6' r='1.1' />
            <circle cx='9' cy='12' r='1.1' />
            <circle cx='15' cy='12' r='1.1' />
            <circle cx='9' cy='18' r='1.1' />
            <circle cx='15' cy='18' r='1.1' />
        </>
    ),
    // An open-jawed spanner on the diagonal. Two tool marks rather than one, because Planning's
    // list kinds need `hardware` and `toFix` to be told apart at arm's length in a car park — one
    // glyph shared between them is the failure `listKindIcon` exists to prevent.
    'wrench': (
        <path d='M15.6 3.4a5 5 0 0 0-6 6.4l-6.2 6.2a2.2 2.2 0 0 0 3.1 3.1l6.2-6.2a5 5 0 0 0 6.4-6l-3 3-3.5-3.5Z' />
    ),
    // A claw hammer, head up. The silhouette of the head is what carries it at 20 px; the handle
    // is drawn as one stroke because a tapered handle turns to mush at that size.
    'hammer': (
        <>
            <path d='M6.5 8.2 9.9 4.8l2.1 2.1 2.6-1.2 4.6 4.6-2.6 1.3-2.1-2.1-3.4 3.4Z' />
            <path d='m10.6 12.4-6 6a2 2 0 0 0 2.8 2.8l6-6' />
        </>
    ),
    // A closed carton seen from the front, with the tape line down it. The tape is what tells it
    // apart from a plain square at a glance, which is the whole job on a list of list kinds.
    'box': (
        <>
            <path d='M3.5 7.6 12 3.5l8.5 4.1v8.8L12 20.5l-8.5-4.1Z' />
            <path d='M3.5 7.6 12 11.7l8.5-4.1M12 11.7v8.8' />
        </>
    ),
    // A ship's anchor: ring, shank, stock and flukes. The glyph for a routine's anchor — the fixed
    // event a plan hangs off — because a routine is moored to breakfast, not scheduled at 07:20.
    'anchor': (
        <>
            <circle cx='12' cy='5' r='2.2' />
            <path d='M12 7.2V21M8 10.5h8' />
            <path d='M3.8 14.5a8.2 8.2 0 0 0 16.4 0' />
        </>
    ),
    // The connection glyph, struck through — the same slash `bell-off` uses, so "this one is off"
    // reads the same way twice. Drawn for the one screen a child meets it on: three arcs and a dot
    // are recognisable at 80 px from across a kitchen, and the arcs are kept short enough that the
    // slash cuts all of them rather than clipping a corner.
    'wifi-off': (
        <>
            <path d='M2.5 8.6a15.5 15.5 0 0 1 19 0' />
            <path d='M5.8 12.4a10.5 10.5 0 0 1 12.4 0' />
            <path d='M9 16.1a5.5 5.5 0 0 1 6 0' />
            <path d='M12 19.6h.01' />
            <path d='M3.5 3.5 20.5 20.5' />
        </>
    ),
    /* A cone and two arcs. The arcs are what make it read as sound rather than as a megaphone or a
       volume slider — this is the one control on the board addressed to somebody who cannot read the
       word beside it, so the shape has to carry the whole meaning on its own. */
    'speaker': (
        <>
            <path d='M11 4.5 6 9H3v6h3l5 4.5V4.5Z' />
            <path d='M15.2 9.4a3.6 3.6 0 0 1 0 5.2' />
            <path d='M18.2 6.6a7.6 7.6 0 0 1 0 10.8' />
        </>
    ),
};

/** Props for {@link Icon}. */
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
    /** Which icon to draw. */
    name: IconName;
    /**
     * Edge length in pixels. Defaults to `24`. Child surfaces should not go
     * below `24`; kiosk surfaces use `32`–`48`.
     */
    size?: number;
    /** Stroke weight. Defaults to `2`. Bump to `2.5` on large celebratory marks. */
    strokeWidth?: number;
    /**
     * A label makes the icon a standalone image for assistive tech. Omit it when
     * the icon sits next to text that already says the same thing — a duplicate
     * announcement is worse than none.
     */
    label?: string;
}

/** Inline SVG icon drawn in `currentColor`. */
export const Icon = ({ name, size = 24, strokeWidth = 2, label, className, ...rest }: IconProps) => (
    <svg
        width={size}
        height={size}
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth={strokeWidth}
        strokeLinecap='round'
        strokeLinejoin='round'
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        focusable='false'
        className={cn('shrink-0', className)}
        {...rest}
    >
        {paths[name]}
    </svg>
);

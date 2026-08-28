/*
 * Which surface the app draws itself at, and the one decision behind it.
 *
 * Deliberately a module of its own rather than a few lines inside `useTheme.ts`. That file boots the
 * palette at import time — it reads `matchMedia` and writes attributes onto <html> — so anything
 * living in it can only be exercised with a DOM standing by. The rule below is a pure function of a
 * stored string and a number, and keeping it here is what lets it be specified without one.
 */

/** How large the UI is drawn — see the `html[data-surface]` rules in tokens.css. */
export type SurfaceMode = 'phone' | 'kiosk' | 'desktop';

/**
 * The width above which a device is a computer rather than something held.
 *
 * Deliberately well clear of a landscape tablet: everything between a phone and this reads as
 * `'phone'`, because that layout is merely roomy on a tablet whereas the desktop one is unusable on
 * a handset. The guess errs small in the one direction where being wrong is cheap.
 */
export const DESKTOP_MIN_WIDTH = 1100;

/**
 * Which surface to draw, given what the household has chosen and how wide the window is.
 *
 * ⚠ **A stored choice always wins, and that is the half this function exists to protect.** A 10"
 * wall tablet and a 10" tablet held in a lap report the same viewport and need very different type
 * sizes, so no measurement can tell them apart — the household says which one a device is, once, in
 * device settings, and nothing here may second-guess it afterwards.
 *
 * What the width decides is only the **first** answer, for a device nobody has configured yet. That
 * used to be `'phone'` unconditionally, which meant every laptop and every unconfigured tablet drew
 * the 38 rem phone column with the rest of the window empty beside it — the app looked like a phone
 * app someone had opened on the wrong machine, and the way out was a settings panel you had to know
 * was there. A guess that is right most of the time and always overridable is strictly better than a
 * constant that is wrong on everything except a phone.
 *
 * `'kiosk'` is never guessed. It is the always-on wall display, it carries a 20 px root and a board
 * that must not scroll, and claiming a device is furniture is exactly the claim a measurement cannot
 * make. It stays a thing the household turns on deliberately.
 *
 * @param stored Whatever is in storage, including nothing.
 * @param viewportWidth The window's width in CSS pixels.
 * @returns The surface to draw.
 */
export const surfaceModeFor = (
    stored: string | null | undefined,
    viewportWidth: number
): SurfaceMode => {
    if (stored === 'phone' || stored === 'kiosk' || stored === 'desktop') return stored;
    return viewportWidth >= DESKTOP_MIN_WIDTH ? 'desktop' : 'phone';
};

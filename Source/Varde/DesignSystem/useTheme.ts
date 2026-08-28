/*
 * ─────────────────────────────────────────────────────────────────────────────
 * Theme, surface mode and the PrimeReact/Cratis variable bridge.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Six separate axes live here, and they are deliberately independent:
 *
 *   data-theme        'light' | 'dark'                  — which palette is active
 *   data-surface      'phone' | 'kiosk' | 'desktop'     — how big everything is
 *   data-ambient      'awake' | 'dim' | 'asleep'        — always-on display state
 *   data-motion       'reduced', or absent              — one member's motion floor
 *   data-celebration  'full' | 'quiet' | 'still'        — one member's completion tier
 *   data-palette      'lowStimulus', or absent          — one member's chroma
 *
 * They are attributes on <html> rather than React context because tokens.css
 * keys off them, and because the kiosk has to be able to change `data-ambient`
 * on a timer without re-rendering the board (a re-render at 02:00 that lands
 * mid-CSS-animation is exactly the kind of thing that burns a pixel).
 *
 * ⚠ The first three are DEVICE-scoped and the last three are MEMBER-scoped, and
 * that difference is the whole reason the last three exist. A wall tablet has one
 * theme, one size and one idle timer, which is right — it is one piece of
 * furniture. It also has four people, and only one of them may need the app
 * turned down today. The values come from `MemberPreferences` and are applied by
 * `Household/Members/Preferences/MemberPresentationContext.tsx`; the appliers
 * live here because the tokens they drive live next door in `tokens.css`, and a
 * second place that writes attributes onto <html> is how two of them come to
 * disagree.
 */

import { useCallback, useEffect, useState } from 'react';

import { surfaceModeFor } from './surfaceMode';
import type { SurfaceMode } from './surfaceMode';

/** The two palettes tokens.css defines. */
export type Theme = 'light' | 'dark';

/** What the user asked for. `'system'` follows `prefers-color-scheme`. */
export type ThemePreference = Theme | 'system';

export type { SurfaceMode } from './surfaceMode';

/** Always-on-display state. Only meaningful on the kiosk. */
export type AmbientState = 'awake' | 'dim' | 'asleep';

const THEME_STORAGE_KEY = 'home-theme';
const SURFACE_STORAGE_KEY = 'home-surface';

const DARK_QUERY = '(prefers-color-scheme: dark)';

const canUseDom = (): boolean => typeof document !== 'undefined';

/** The OS-level preference, or `'light'` where there is no browser to ask. */
export const getSystemTheme = (): Theme =>
    canUseDom() && window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';

/** The persisted preference, or `'system'` when the user has never chosen. */
export const getStoredThemePreference = (): ThemePreference => {
    if (!canUseDom()) return 'system';
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
};

/**
 * The surface this device should draw: the household's stored choice, or a guess from the window.
 *
 * See {@link surfaceModeFor} for why the guess is allowed and why it never guesses `'kiosk'`.
 */
export const getStoredSurfaceMode = (): SurfaceMode => {
    if (!canUseDom()) return 'phone';
    return surfaceModeFor(window.localStorage.getItem(SURFACE_STORAGE_KEY), window.innerWidth);
};

/** Resolves a preference to the palette that will actually be painted. */
export const resolveTheme = (preference: ThemePreference): Theme =>
    preference === 'system' ? getSystemTheme() : preference;

/*
 * ── The bridge ───────────────────────────────────────────────────────────────
 *
 * The pt preset reaches every widget slot PrimeReact exposes, but not every
 * pixel Cratis paints: `FormElement` addons, validation messages, breadcrumb
 * rules, `CommandForm` field chrome and a handful of other wrapper elements
 * read `--cratis-*` / `--p-*` / legacy PrimeReact variables directly in their
 * own stylesheet. Those cannot be reached by `pt` at all, so they are mapped
 * onto Varde tokens here.
 *
 * Injected as a <style> element at runtime rather than written into tokens.css
 * because any stylesheet a component package appends to <head> later would
 * otherwise win on document order. Appending ours last removes the race.
 *
 * The mapping itself is theme-agnostic: it points at `--home-*` variables, and
 * those flip themselves via the `[data-theme='dark']` block in tokens.css. So
 * this runs exactly once, on boot, and never again.
 */
const BRIDGE_ELEMENT_ID = 'home-primereact-bridge';

const BRIDGE_CSS = `
:root {
    /* ── Legacy PrimeReact variables (PrimeReact 10 / Cratis v1 chrome) ── */
    --primary-color:          var(--home-primary-500);
    --primary-color-text:     var(--home-primary-on);
    --primary-300:            var(--home-primary-300);
    --primary-400:            var(--home-primary-400);
    --primary-500:            var(--home-primary-500);
    --primary-600:            var(--home-primary-600);
    --highlight-bg:           var(--home-primary-50);
    --highlight-text-color:   var(--home-primary-700);
    --surface-ground:         var(--home-canvas);
    --surface-card:           var(--home-surface);
    --surface-section:        var(--home-subtle);
    --surface-border:         var(--home-border-default);
    --surface-hover:          var(--home-subtle);
    --surface-overlay:        var(--home-surface);
    --surface-0:              var(--home-surface);
    --surface-50:             var(--home-canvas);
    --surface-100:            var(--home-subtle);
    --surface-200:            var(--home-muted);
    --text-color:             var(--home-text-primary);
    --text-color-secondary:   var(--home-text-secondary);
    --border-radius:          0.875rem;
    --maskbg:                 var(--home-scrim);
    --focus-ring:             var(--home-ring-focus);
    --focus-ring-color:       var(--home-primary-500);
    --focus-ring-shadow:      var(--home-ring-focus);

    /* ── PrimeReact v4 design-token variables ── */
    --p-primary-color:            var(--home-primary-500);
    --p-primary-contrast-color:   var(--home-primary-on);
    --p-primary-300:              var(--home-primary-300);
    --p-primary-400:              var(--home-primary-400);
    --p-primary-500:              var(--home-primary-500);
    --p-primary-600:              var(--home-primary-600);
    --p-highlight-background:     var(--home-primary-50);
    --p-highlight-color:          var(--home-primary-700);
    --p-surface-0:                var(--home-surface);
    --p-surface-100:              var(--home-subtle);
    --p-surface-200:              var(--home-muted);
    --p-content-background:       var(--home-surface);
    --p-content-hover-background: var(--home-subtle);
    --p-content-border-color:     var(--home-border-default);
    --p-content-border-radius:    0.875rem;
    --p-overlay-modal-background: var(--home-surface);
    --p-text-color:               var(--home-text-primary);
    --p-text-muted-color:         var(--home-text-secondary);
    --p-focus-ring-shadow:        var(--home-ring-focus);
    --p-mask-background:          var(--home-scrim);
    --p-green-500:                var(--home-done-fill);
    --p-orange-500:               var(--home-coin-fill);
    --p-red-500:                  var(--home-overdue-fill);
    --p-blue-500:                 var(--home-due-fill);

    /* ── Cratis-owned chrome ── */
    --cratis-surface-0:             var(--home-surface);
    --cratis-surface-100:           var(--home-subtle);
    --cratis-surface-200:           var(--home-muted);
    --cratis-surface-ground:        var(--home-canvas);
    --cratis-surface-section:       var(--home-subtle);
    --cratis-surface-card:          var(--home-surface);
    --cratis-surface-overlay:       var(--home-surface);
    --cratis-surface-hover:         var(--home-subtle);
    --cratis-surface-border:        var(--home-border-default);
    --cratis-text-color:            var(--home-text-primary);
    --cratis-text-color-secondary:  var(--home-text-secondary);
    --cratis-primary-color:         var(--home-primary-500);
    --cratis-primary-color-text:    var(--home-primary-on);
    --cratis-primary-300:           var(--home-primary-300);
    --cratis-primary-400:           var(--home-primary-400);
    --cratis-primary-500:           var(--home-primary-500);
    --cratis-primary-600:           var(--home-primary-600);
    --cratis-highlight-bg:          var(--home-primary-50);
    --cratis-highlight-text-color:  var(--home-primary-700);
    --cratis-green-500:             var(--home-done-fill);
    --cratis-orange-500:            var(--home-coin-fill);
    --cratis-red-500:               var(--home-overdue-fill);
    --cratis-border-radius:         0.875rem;
    --cratis-focus-ring:            var(--home-ring-focus);
    --cratis-maskbg:                var(--home-scrim);
}
`;

/** Injects the PrimeReact/Cratis → Varde variable bridge exactly once. */
export const ensureHomeBridge = (): void => {
    if (!canUseDom()) return;
    if (document.getElementById(BRIDGE_ELEMENT_ID)) return;

    const style = document.createElement('style');
    style.id = BRIDGE_ELEMENT_ID;
    style.textContent = BRIDGE_CSS;
    document.head.appendChild(style);
};

/** Paints a palette: sets `data-theme`, syncs `color-scheme`, guarantees the bridge. */
export const applyTheme = (theme: Theme): void => {
    if (!canUseDom()) return;
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    ensureHomeBridge();
};

/** Sets the surface mode, which rescales the whole rem-based type scale. */
export const applySurfaceMode = (mode: SurfaceMode): void => {
    if (!canUseDom()) return;
    document.documentElement.setAttribute('data-surface', mode);
};

/** Sets the always-on-display state. Only the kiosk ever moves off `'awake'`. */
export const applyAmbientState = (state: AmbientState): void => {
    if (!canUseDom()) return;
    document.documentElement.setAttribute('data-ambient', state);
};

/** How much a completion is allowed to move on screen, as `tokens.css` spells it. */
export type CelebrationTier = 'full' | 'quiet' | 'still';

const setOrRemove = (attribute: string, value: string | undefined): void => {
    if (!canUseDom()) return;
    const root = document.documentElement;
    if (value === undefined) root.removeAttribute(attribute);
    else root.setAttribute(attribute, value);
};

/**
 * Asks for less motion than the operating system already asks for.
 *
 * ⚠ **Takes a boolean rather than a preference, and the asymmetry is the point.**
 * `true` writes `data-motion='reduced'`; `false` REMOVES the attribute rather
 * than writing a "standard" value, because there is no such value and there must
 * never be one. A member preference is an additional reason to flatten motion; it
 * is never a way to re-enable motion the machine's owner has switched off, and a
 * wall tablet has one OS setting and four users. The rule in `tokens.css`
 * section 7 keys on `'reduced'` alone, so an absent attribute simply leaves the
 * `prefers-reduced-motion` block to answer on its own.
 *
 * @param reduced Whether this member wants motion reduced regardless of the OS.
 */
export const applyMotionPreference = (reduced: boolean): void =>
    setOrRemove('data-motion', reduced ? 'reduced' : undefined);

/**
 * Sets how much a completion is allowed to move.
 *
 * @param tier The tier in force, or `undefined` while the member's settings are
 * still in flight — which leaves the attribute off and the components animating
 * at their authored `full` tier, so this is only ever passed `undefined` when
 * something else has already ruled out a completion happening.
 */
export const applyCelebrationTier = (tier: CelebrationTier | undefined): void =>
    setOrRemove('data-celebration', tier);

/**
 * Pulls the chroma out of every identity, status and progression colour.
 *
 * @param lowStimulus Whether this member wants the quieter palette. `false`
 * removes the attribute, which costs nothing: the `@theme inline` aliases fall
 * back to the ordinary tokens when no `--home-*-lowered` value is defined.
 */
export const applyPalette = (lowStimulus: boolean): void =>
    setOrRemove('data-palette', lowStimulus ? 'lowStimulus' : undefined);

/**
 * Which colours the app is drawn in, as `tokens.css` section 8 spells it.
 *
 * A string rather than the generated numeric `Look`, for the same reason {@link CelebrationTier} is:
 * what leaves this layer is an HTML attribute value, and the mapping happens once so no component
 * ever compares an integer. `Household/Members/Preferences/memberPresentationState.ts` owns the
 * translation from the enum.
 */
export type LookName = 'blueberry' | 'rose' | 'fjord' | 'sand';

const LOOK_STORAGE_KEY = 'home-look';

const isLookName = (value: unknown): value is LookName =>
    value === 'blueberry' || value === 'rose' || value === 'fjord' || value === 'sand';

/**
 * The look this device was left on, or `'blueberry'` where nobody has chosen.
 *
 * ⚠ **A device-scoped look exists because of who is actually looking at the wall.** The kiosk idle
 * sign-out is 90 seconds, so the surface on the kitchen wall for roughly sixteen hours a day is the
 * member picker, signed out — and `MemberPresentationProvider` mounts inside `SignedIn`, so no
 * per-member setting can ever reach it. Without this, the screen the household looks at most would be
 * the one screen nobody can make theirs.
 *
 * ⚠ **This is not the shared-speaker problem D19 refused.** A speaker has no audience control and its
 * output reaches a sibling in the next room. A look is visible, instantly reversible, addressed to
 * whoever is standing in front of it, and carries no comparison — exactly like light/dark and surface
 * size, which are already set by whoever last touched the gear.
 *
 * @returns The stored device look, falling back to the base accent.
 */
export const getStoredDeviceLook = (): LookName => {
    if (!canUseDom()) return 'blueberry';
    try {
        const stored = window.localStorage.getItem(LOOK_STORAGE_KEY);
        return isLookName(stored) ? stored : 'blueberry';
    } catch {
        return 'blueberry';
    }
};

/**
 * Paints a look.
 *
 * ⚠ **One writer, one resolver, and the fallback is resolved INSIDE this function on purpose.** The
 * note at the top of this module says a second place that writes attributes onto `<html>` is how two
 * of them come to disagree; the same is true of a second place that decides what to write when there
 * is nothing to write. Both callers — the boot sequence below, and
 * `MemberPresentationProvider` — hand this whatever they have and let it decide, so
 * `applyLook(undefined)` means *"nobody in particular is looking at this screen"* rather than
 * *"remove the colours"*.
 *
 * That is what makes sign-out correct without anything remembering to handle sign-out: the provider
 * un-mounts, calls this with nothing, and the wall goes back to being the household's device rather
 * than wearing whoever used it last for the next sixteen hours, invisibly.
 *
 * @param look The signed-in member's look, or nothing to fall back to the device's own.
 */
export const applyLook = (look?: LookName): void =>
    setOrRemove('data-look', look ?? getStoredDeviceLook());

/**
 * Applies the persisted (or system) theme and surface mode before React's first
 * render, so nothing ever paints in the wrong palette and then corrects itself.
 * Called at module load — importing this module is what boots the theme.
 */
const bootstrap = (): void => {
    if (!canUseDom()) return;
    applyTheme(resolveTheme(getStoredThemePreference()));
    applySurfaceMode(getStoredSurfaceMode());
    applyAmbientState('awake');

    // Before the first paint, like the theme and for the same reason: the member picker is what the
    // wall shows most of the day and it is drawn long before anybody signs in.
    applyLook(undefined);
};

bootstrap();

/** What {@link useTheme} hands back. */
export interface UseThemeResult {
    /** The palette currently painted. */
    theme: Theme;
    /** What the user asked for — `'system'` included. */
    preference: ThemePreference;
    /** Choose a palette, or follow the OS. Persisted. */
    setPreference: (preference: ThemePreference) => void;
    /** Flips between light and dark, pinning the result (leaves `'system'`). */
    toggleTheme: () => void;
}

/**
 * The theme hook.
 *
 * Subscribes to `prefers-color-scheme` so a household that leaves the app on
 * `'system'` follows the tablet's own night mode without anyone touching it.
 */
export const useTheme = (): UseThemeResult => {
    const [preference, setPreferenceState] = useState<ThemePreference>(getStoredThemePreference);
    const [theme, setThemeState] = useState<Theme>(() => resolveTheme(getStoredThemePreference()));

    useEffect(() => {
        const resolved = resolveTheme(preference);
        setThemeState(resolved);
        applyTheme(resolved);

        if (preference !== 'system' || !canUseDom()) return;

        const media = window.matchMedia(DARK_QUERY);
        const onChange = (event: MediaQueryListEvent) => {
            const next: Theme = event.matches ? 'dark' : 'light';
            setThemeState(next);
            applyTheme(next);
        };

        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, [preference]);

    const setPreference = useCallback((next: ThemePreference) => {
        if (canUseDom()) window.localStorage.setItem(THEME_STORAGE_KEY, next);
        setPreferenceState(next);
    }, []);

    const toggleTheme = useCallback(() => {
        setPreference(resolveTheme(getStoredThemePreference()) === 'dark' ? 'light' : 'dark');
    }, [setPreference]);

    return { theme, preference, setPreference, toggleTheme };
};

/** What {@link useSurfaceMode} hands back. */
export interface UseSurfaceModeResult {
    /** The active surface mode. */
    surface: SurfaceMode;
    /** Switch surface mode. Persisted, because a wall tablet is set up once. */
    setSurface: (mode: SurfaceMode) => void;
}

/**
 * Surface mode hook.
 *
 * Persisted rather than derived from viewport width on purpose: a 10" wall
 * tablet and a 10" tablet held in a lap report the same viewport but need very
 * different type sizes, and no media query can tell them apart. The household
 * says which one this device is, once, in settings.
 */
export const useSurfaceMode = (): UseSurfaceModeResult => {
    const [surface, setSurfaceState] = useState<SurfaceMode>(getStoredSurfaceMode);

    useEffect(() => {
        applySurfaceMode(surface);
    }, [surface]);

    const setSurface = useCallback((mode: SurfaceMode) => {
        if (canUseDom()) window.localStorage.setItem(SURFACE_STORAGE_KEY, mode);
        setSurfaceState(mode);
    }, []);

    return { surface, setSurface };
};

/** What {@link useDeviceLook} hands back. */
export interface UseDeviceLookResult {
    /** The look this device is set to. */
    look: LookName;
    /** Change the device's look. Persisted, like the theme and the surface mode. */
    setLook: (look: LookName) => void;
}

/**
 * The device's own look, for the gear panel.
 *
 * Persisted rather than derived from anything, and deliberately not recorded anywhere the household
 * can audit: there is no event, no stream and no note of who chose it — exactly like `data-theme` and
 * `data-surface`. A look nobody can be held to is the only kind that costs nothing to change.
 *
 * ⚠ This only paints while nobody is signed in. `MemberPresentationProvider` overrides it with the
 * signed-in member's own look and hands control back on sign-out, which is what
 * {@link applyLook}'s fallback is for.
 */
export const useDeviceLook = (): UseDeviceLookResult => {
    const [look, setLookState] = useState<LookName>(getStoredDeviceLook);

    useEffect(() => {
        applyLook(look);
    }, [look]);

    const setLook = useCallback((next: LookName) => {
        if (canUseDom()) {
            try {
                window.localStorage.setItem(LOOK_STORAGE_KEY, next);
            } catch {
                // A forbidden store costs the look on the next boot, which is not worth failing on.
            }
        }
        setLookState(next);
    }, []);

    return { look, setLook };
};

/** Options for {@link useAmbientState}. */
export interface UseAmbientStateOptions {
    /** Turn the whole mechanism on. Only the kiosk board passes `true`. */
    enabled: boolean;
    /** Idle milliseconds before dimming. Defaults to 3 minutes. */
    dimAfterMs?: number;
    /** Idle milliseconds before the deepest state. Defaults to 12 minutes. */
    sleepAfterMs?: number;
}

/**
 * Drives `data-ambient` on the kiosk from user activity.
 *
 * Why idle time and not a clock: a kitchen at 07:15 on a winter morning is dark
 * and a kitchen at 21:00 in June is bright, so wall-clock rules get it wrong
 * half the year. Activity is the honest signal — somebody is standing here, or
 * nobody is.
 *
 * Note that `asleep` never blanks the screen. The board's job is to be readable
 * from across the room at a glance; it just stops being a light source.
 */
export const useAmbientState = ({
    enabled,
    dimAfterMs = 3 * 60 * 1000,
    sleepAfterMs = 12 * 60 * 1000,
}: UseAmbientStateOptions): AmbientState => {
    const [state, setState] = useState<AmbientState>('awake');

    useEffect(() => {
        if (!enabled || !canUseDom()) {
            setState('awake');
            applyAmbientState('awake');
            return;
        }

        let dimTimer = 0;
        let sleepTimer = 0;

        const schedule = () => {
            window.clearTimeout(dimTimer);
            window.clearTimeout(sleepTimer);
            dimTimer = window.setTimeout(() => setState('dim'), dimAfterMs);
            sleepTimer = window.setTimeout(() => setState('asleep'), sleepAfterMs);
        };

        const wake = () => {
            setState('awake');
            schedule();
        };

        window.addEventListener('pointerdown', wake, { passive: true });
        window.addEventListener('keydown', wake, { passive: true });
        window.addEventListener('touchstart', wake, { passive: true });
        schedule();

        return () => {
            window.clearTimeout(dimTimer);
            window.clearTimeout(sleepTimer);
            window.removeEventListener('pointerdown', wake);
            window.removeEventListener('keydown', wake);
            window.removeEventListener('touchstart', wake);
        };
    }, [enabled, dimAfterMs, sleepAfterMs]);

    useEffect(() => {
        applyAmbientState(state);
    }, [state]);

    return state;
};

/*
 * ─────────────────────────────────────────────────────────────────────────────
 * Theme, surface mode and the PrimeReact/Cratis variable bridge.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Three separate axes live here, and they are deliberately independent:
 *
 *   data-theme    'light' | 'dark'                  — which palette is active
 *   data-surface  'phone' | 'kiosk' | 'desktop'     — how big everything is
 *   data-ambient  'awake' | 'dim' | 'asleep'        — always-on display state
 *
 * They are attributes on <html> rather than React context because tokens.css
 * keys off them, and because the kiosk has to be able to change `data-ambient`
 * on a timer without re-rendering the board (a re-render at 02:00 that lands
 * mid-CSS-animation is exactly the kind of thing that burns a pixel).
 */

import { useCallback, useEffect, useState } from 'react';

/** The two palettes tokens.css defines. */
export type Theme = 'light' | 'dark';

/** What the user asked for. `'system'` follows `prefers-color-scheme`. */
export type ThemePreference = Theme | 'system';

/** How large the UI is drawn — see the `html[data-surface]` rules in tokens.css. */
export type SurfaceMode = 'phone' | 'kiosk' | 'desktop';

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

/** The persisted surface mode. Defaults to `'phone'` — the smallest, safest guess. */
export const getStoredSurfaceMode = (): SurfaceMode => {
    if (!canUseDom()) return 'phone';
    const stored = window.localStorage.getItem(SURFACE_STORAGE_KEY);
    return stored === 'phone' || stored === 'kiosk' || stored === 'desktop' ? stored : 'phone';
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
 * onto HomeApp tokens here.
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

/** Injects the PrimeReact/Cratis → HomeApp variable bridge exactly once. */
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

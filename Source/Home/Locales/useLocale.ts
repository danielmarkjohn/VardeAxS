import { useCallback, useSyncExternalStore } from 'react';

import { getCurrentLocale, type Locale, setCurrentLocale, subscribeToLocale } from './Strings';

/** What {@link useLocale} hands back. */
export interface UseLocaleResult {
    /** The language currently being rendered. */
    locale: Locale;
    /** Switch language. Persisted to `localStorage`, and applied to `<html lang>`. */
    setLocale: (locale: Locale) => void;
    /** Flips between the two languages. */
    toggleLocale: () => void;
}

/**
 * Subscribes a component to the active language.
 *
 * `useSyncExternalStore` rather than component state, because the locale is module state that
 * `strings` reads through on every access — React has to be told it changed, and it has to be told
 * in a way that stays correct when several components read it at once. The `strings` proxy itself
 * needs no hook: re-rendering for any reason is enough to pick up the new language.
 *
 * @returns The active locale and the two ways to change it.
 */
export const useLocale = (): UseLocaleResult => {
    const locale = useSyncExternalStore(subscribeToLocale, getCurrentLocale, getCurrentLocale);

    const setLocale = useCallback((next: Locale) => setCurrentLocale(next), []);
    const toggleLocale = useCallback(() => setCurrentLocale(locale === 'no' ? 'en' : 'no'), [locale]);

    return { locale, setLocale, toggleLocale };
};

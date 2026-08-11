import { afterAll, beforeAll } from 'vitest';

import { getCurrentLocale, type Locale, localeStorageKey, setCurrentLocale } from 'Strings';

/**
 * Pins the language for one spec file and puts it back afterwards.
 *
 * ⚠ Not optional, and not "belt and braces". `vite.config.ts` runs the suite with `isolate: false`,
 * so every spec file in a worker shares one module instance of `Strings` — and `currentLocale` is
 * module state. A file that switched language and walked away would decide what the *next* file's
 * sentences say, and the failure would land there rather than here.
 *
 * @param locale The language this file's expectations are written in.
 */
export const speakingIn = (locale: Locale): void => {
    let previous: Locale;

    beforeAll(() => {
        previous = getCurrentLocale();
        setCurrentLocale(locale);
    });

    afterAll(() => {
        setCurrentLocale(previous);
        // `setCurrentLocale` persists, and a stored choice outranks the browser's language on the
        // next `resolveLocale()`. Leaving one behind would hand the whole suite a language.
        localStorage.removeItem(localeStorageKey);
    });
};

import en from './en';
import no from './no';

/**
 * The shape of a locale, derived from the English tree.
 *
 * Every leaf widens from its literal type to `string`, and every branch recurses. Widening is the
 * point: without it `en`'s `as const` would make each key's type its own English sentence, and the
 * Norwegian tree — which by definition holds different sentences — could never satisfy it.
 */
export type Translation<T> = { readonly [K in keyof T]: T[K] extends string ? string : Translation<T[K]> };

type TranslationNode = string | { readonly [key: string]: TranslationNode };

/** Every string the UI can render, as one tree. */
export type Strings = Translation<typeof en>;

/**
 * The languages the UI ships in.
 *
 * `'no'` is the frontend's own token — it names the `Locales/no/` folder and is what gets persisted.
 * It is NOT what the backend is told; see {@link getAcceptLanguage}.
 */
export type Locale = 'en' | 'no';

/** Where the chosen language is persisted. Sits alongside `home-theme` and `home-surface`. */
export const localeStorageKey = 'home-locale';

/**
 * The two locale trees.
 *
 * ⚠ This annotation is the compile-time parity gate for the Norwegian tree. `no` is checked against
 * `Strings`, which is derived from `en` — so a key that exists in `en/` and is missing or misspelled
 * in `no/` is a `tsc` error naming the exact path, not a page that renders `undefined` in front of a
 * child. The other direction (a key in `no/` that no longer exists in `en/`) is invisible to
 * TypeScript here, which is what `for_localeKeyParity/` exists to catch.
 */
export const translations: Record<Locale, Strings> = { en, no };

/**
 * Narrows an arbitrary value to a {@link Locale}.
 * @param value The value to check — typically off `localStorage` or a browser language list.
 * @returns True when the value is a locale this app ships.
 */
export function isLocale(value: string | null | undefined): value is Locale {
    return value === 'en' || value === 'no';
}

const canUseDom = (): boolean => typeof document !== 'undefined';

const resolveStoredLocale = (): Locale | undefined => {
    if (typeof localStorage === 'undefined') return undefined;
    const stored = localStorage.getItem(localeStorageKey);
    return isLocale(stored) ? stored : undefined;
};

/**
 * The locale implied by the browser's own language list.
 *
 * Norwegian is matched on `nb` (Bokmål), `nn` (Nynorsk) and the deprecated `no` macrolanguage alike.
 * Nynorsk in particular has to be caught here: ASP.NET will not match `nn-NO` to `nb-NO` on its own,
 * so a Nynorsk-configured tablet that was left to negotiate for itself would read Norwegian chrome
 * beside English validator messages.
 */
const resolveBrowserLocale = (): Locale | undefined => {
    if (typeof navigator === 'undefined') return undefined;

    const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const language of languages) {
        const tag = language.toLowerCase();
        if (tag.startsWith('nb') || tag.startsWith('nn') || tag.startsWith('no')) return 'no';
        if (tag.startsWith('en')) return 'en';
    }

    return undefined;
};

/**
 * What the app opens in: the stored choice, then the browser's language, then Norwegian.
 *
 * Norwegian is last rather than English because the household this app is for is Norwegian and the
 * primary user is seven. English is a language somebody chooses — from the toggle, or by running a
 * browser configured for it — never one she is handed by default.
 */
const resolveLocale = (): Locale => resolveStoredLocale() ?? resolveBrowserLocale() ?? 'no';

let currentLocale = resolveLocale();

/** The HTTP header the backend negotiates the message language from. */
export const acceptLanguageHeader = 'Accept-Language';

/**
 * The BCP-47 culture codes the backend localizes on.
 *
 * Kept in step by hand with `HomeRequestLocalization.SupportedUiCultures`. The frontend keeps its
 * own `'en' | 'no'` token everywhere else — only the value that crosses the wire is a culture code,
 * because `nb-NO` is what a `.nb-NO.resx` satellite is actually keyed on.
 */
const acceptLanguageByLocale: Record<Locale, string> = {
    en: 'en',
    no: 'nb-NO',
};

/**
 * The BCP-47 tag a locale is spoken and negotiated under.
 *
 * One tag, three consumers: the `Accept-Language` header, `<html lang>`, and the voice a
 * `SpeechSynthesisUtterance` is read in. They must agree — a page announced `nb-NO` and spoken by
 * an English voice is the worst of both — so the map is stated once and read through here.
 *
 * @param locale The locale to translate.
 * @returns The BCP-47 code.
 */
export function languageTagFor(locale: Locale): string {
    return acceptLanguageByLocale[locale];
}

/**
 * The culture code to send as `Accept-Language`.
 * @returns The BCP-47 code for the current locale.
 */
export function getAcceptLanguage(): string {
    return languageTagFor(currentLocale);
}

/**
 * The language currently being rendered.
 * @returns The active locale.
 */
export function getCurrentLocale(): Locale {
    return currentLocale;
}

/**
 * The whole strings tree for one specific locale, ignoring what is currently selected.
 * @param locale The locale to read.
 * @returns That locale's tree.
 */
export function getStrings(locale: Locale): Strings {
    return translations[locale];
}

const listeners = new Set<() => void>();

/**
 * Subscribes to language changes.
 * @param listener Called after the locale changes.
 * @returns A function that removes the subscription.
 */
export function subscribeToLocale(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/**
 * Publishes the active language to the document.
 *
 * `<html lang>` is not decoration: it is what a screen reader picks a voice and pronunciation rules
 * from, and what a browser hyphenates and spell-checks against. A Norwegian page announced by an
 * English voice is close to unusable, and there is no other place this can be set from — the static
 * attribute in `index.html` is only a first guess, made before any JavaScript has run.
 */
function applyDocumentLanguage(locale: Locale): void {
    if (!canUseDom()) return;
    document.documentElement.lang = languageTagFor(locale);
}

/**
 * Switches language, persists the choice, and tells everything that is listening.
 * @param locale The language to switch to.
 */
export function setCurrentLocale(locale: Locale): void {
    if (locale === currentLocale) return;

    currentLocale = locale;

    if (typeof localStorage !== 'undefined') {
        localStorage.setItem(localeStorageKey, locale);
    }

    applyDocumentLanguage(locale);

    // Every subsequent command and query picks up the new `Accept-Language` through the Arc
    // `httpHeadersCallback`, so backend validator messages follow the toggle without a reload.
    for (const listener of listeners) listener();
}

/**
 * Fills the `{placeholder}` slots in a string.
 *
 * Values are substituted into the sentence rather than concatenated around it, because word order is
 * not a constant: `'{xp} xp to level {level}'` and its Bokmål counterpart put the same two values in
 * different places, and a template is the only form that survives that. An unmatched placeholder is
 * left as written — visible in the UI, which is how a missing value gets noticed.
 *
 * @param template The string to fill, from {@link strings}.
 * @param values The values to substitute, keyed by placeholder name.
 * @returns The filled string.
 */
export function format(template: string, values: Readonly<Record<string, string | number>>): string {
    return template.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
        Object.hasOwn(values, key) ? String(values[key]) : placeholder
    );
}

/*
 * ── Why a Proxy ──────────────────────────────────────────────────────────────────────────────────
 *
 * `strings` is imported once, at module scope, all over the app. If it were simply
 * `translations[currentLocale]`, every one of those imports would be bound to whichever tree was
 * active when the module first evaluated, and switching language would need a reload to take effect.
 *
 * The Proxy makes every property access resolve against the CURRENT locale at the moment it is read,
 * so a single `strings.chores.card.outgrown` in a component renders Norwegian or English purely
 * because of when React re-ran it. The branch proxies are cached by path, so this costs one map
 * lookup per branch rather than an allocation per render.
 */
const proxyCache = new Map<string, object>();

const nodeAt = (path: readonly string[]): TranslationNode =>
    path.reduce<TranslationNode>(
        (node, segment) => (node as Record<string, TranslationNode>)[segment],
        translations[currentLocale] as TranslationNode
    );

const createStringsProxy = <T extends TranslationNode>(path: readonly string[] = []): T => {
    const cacheKey = path.join('.');
    const cached = proxyCache.get(cacheKey);
    if (cached) return cached as T;

    const proxy = new Proxy(
        {},
        {
            get(_target, property) {
                if (typeof property === 'symbol') return undefined;

                const node = nodeAt(path) as Record<string, TranslationNode>;
                const value = node[property];
                if (typeof value === 'string' || value === undefined) return value;

                return createStringsProxy([...path, property]);
            },
            getOwnPropertyDescriptor(_target, property) {
                if (typeof property === 'symbol') return undefined;
                if (!(property in (nodeAt(path) as Record<string, TranslationNode>))) return undefined;
                return { enumerable: true, configurable: true };
            },
            has(_target, property) {
                if (typeof property === 'symbol') return false;
                return property in (nodeAt(path) as Record<string, TranslationNode>);
            },
            ownKeys() {
                const node = nodeAt(path);
                return typeof node === 'string' ? [] : Reflect.ownKeys(node);
            },
        }
    );

    proxyCache.set(cacheKey, proxy);
    return proxy as T;
};

/**
 * Every user-facing string in the app.
 *
 * Import it as `import strings from 'Strings';` and read through it — `strings.chores.card.outgrown`
 * — never a relative path and never an inline literal. See `Locales/README.md`.
 */
const strings: Strings = createStringsProxy<Strings>();

// Set `<html lang>` from the resolved locale at module load, before React's first render, for the
// same reason the theme is applied at module load: the document must never be briefly wrong.
applyDocumentLanguage(currentLocale);

export default strings;

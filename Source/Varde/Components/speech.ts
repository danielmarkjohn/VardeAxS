/*
 * ── The reader's voice ───────────────────────────────────────────────────────────────────────────
 *
 * `Planning/Decisions/DECIDED-D19-the-app-is-silent-the-board-is-not.md` draws one line and this
 * module sits on the permitted side of it:
 *
 *   • **The app's own voice** — a chime on completion, a fanfare on a level-up, a tick — is ⛔
 *     never, and absent rather than off-by-default. A speaker in a kitchen has no audience: the
 *     sibling in the next room hears the celebration for a chore she did not do, and no audience
 *     rule in the model can reach a sound.
 *   • **The reader's voice** — a member taps and hears what one card says — is ✅ allowed, because
 *     for a child who does not read fluently that is access, not decoration.
 *
 * ⚠ So there is deliberately **no primitive here that the app could speak with by itself**. No
 * `Audio`, no `AudioContext`, no tone, no queue, no "announce". {@link speak} takes a sentence and
 * says it once, and the only thing that may call it is a handler on a control a person pressed. The
 * constraint is a convention rather than a mechanism — nothing in the type system stops a
 * `useEffect` from calling it — which is exactly why it is written here, where somebody about to do
 * that is standing.
 *
 * ── Why availability is a store rather than a question ───────────────────────────────────────────
 *
 * `speechSynthesis.getVoices()` is **asynchronous on first call in Chrome**: it answers `[]` and
 * fires `voiceschanged` once the list arrives. A component asking the question synchronously would
 * hide the control on every first render and never look again — a seven-year-old with a button that
 * is not there. So the voice list is module state with a subscription, read through
 * `useSyncExternalStore`, and the control appears when the list does.
 */

/**
 * A voice, reduced to the one property choosing one needs.
 *
 * Structural on purpose: a spec hands in `{ lang: 'nb-NO' }` rather than manufacturing a
 * `SpeechSynthesisVoice`, which no test environment can construct.
 */
export interface SpokenLanguage {
    /** The BCP-47 tag the voice speaks, as the platform reports it. */
    readonly lang: string;
}

/** The stable empty answer, so `useSyncExternalStore` never sees a new array for no news. */
const noVoices: readonly SpeechSynthesisVoice[] = [];

/** What unsubscribing from a device that has no speech at all does. */
const nothingToUnsubscribe = (): void => undefined;

/**
 * The primary subtag of a language tag, lowercased — `nb-NO` → `nb`, `en_US` → `en`.
 *
 * Underscores as well as hyphens, because platforms are inconsistent about which they report.
 *
 * @param languageTag The tag to reduce.
 * @returns The primary subtag.
 */
const primarySubtagOf = (languageTag: string): string =>
    languageTag.toLowerCase().replace(/_/g, '-').split('-')[0];

/**
 * Whether a voice can be understood as speaking a language.
 *
 * Norwegian is matched on `nb`, `nn` and the deprecated `no` macrolanguage alike — the same three
 * `Strings.resolveBrowserLocale` folds together, and for the same reason. A Nynorsk voice reading
 * Bokmål is a reader with an accent; no voice at all is a button that does nothing, and on a screen
 * a child is learning to trust the second is far worse than the first.
 *
 * Only the primary subtag is compared, so an `en-GB` voice speaks `en` and an `nb-NO` voice speaks
 * `nb-NO`. Region is a preference, never a requirement.
 *
 * @param voiceLanguage The tag the voice reports.
 * @param languageTag The tag the app wants spoken.
 * @returns True when the voice will do.
 */
export const languageMatches = (voiceLanguage: string, languageTag: string): boolean => {
    const norwegian = new Set(['nb', 'nn', 'no']);
    const spoken = primarySubtagOf(voiceLanguage);
    const wanted = primarySubtagOf(languageTag);

    if (norwegian.has(wanted)) return norwegian.has(spoken);
    return spoken === wanted;
};

/**
 * The first installed voice that can speak a language, or `undefined` when there is none.
 *
 * `undefined` is the whole of the degraded path: no voice means no control, rather than a control
 * that produces silence.
 *
 * @param voices Every voice the platform offers.
 * @param languageTag The tag the app wants spoken.
 * @returns The voice to use, or `undefined`.
 */
export const voiceFor = <TVoice extends SpokenLanguage>(
    voices: readonly TVoice[],
    languageTag: string
): TVoice | undefined => voices.find(voice => languageMatches(voice.lang, languageTag));

/**
 * The platform's speech synthesis, or `undefined` where there is none.
 *
 * Absent in jsdom, absent in a server render, and absent in at least one embedded browser. Every
 * entry point below has to survive it.
 */
const synthesis = (): SpeechSynthesis | undefined =>
    typeof globalThis.speechSynthesis === 'undefined' ? undefined : globalThis.speechSynthesis;

let voices: readonly SpeechSynthesisVoice[] = noVoices;

/**
 * Re-reads the platform's voice list, keeping the previous array when nothing about it changed.
 *
 * ⚠ Chrome returns a **new array on every call**, so handing that straight to
 * `useSyncExternalStore` would be a snapshot that is never equal to itself — React answers that
 * with an infinite re-render, not a warning anybody reads. Comparing the languages and keeping the
 * old reference is what makes the store legal.
 *
 * Languages are all that is compared, because the language is all this module reads.
 *
 * @returns True when the list actually changed.
 */
const refresh = (): boolean => {
    const next = synthesis()?.getVoices() ?? noVoices;
    const unchanged =
        next.length === voices.length && next.every((voice, at) => voice.lang === voices[at].lang);

    if (unchanged) return false;

    voices = next;
    return true;
};

/**
 * Every voice installed on this device, as of the last time anybody looked.
 * @returns The voice list — the same array reference until the list itself changes.
 */
export const getVoices = (): readonly SpeechSynthesisVoice[] => {
    refresh();
    return voices;
};

/**
 * Subscribes to the platform's voice list.
 *
 * The subscription is per-caller rather than a module-level singleton listener, so a component that
 * unmounts leaves nothing behind and a spec can install a different fake between cases.
 *
 * @param listener Called after the voice list changes.
 * @returns A function that removes the subscription.
 */
export const subscribeToVoices = (listener: () => void): (() => void) => {
    const speech = synthesis();
    refresh();

    if (!speech) return nothingToUnsubscribe;

    const onVoicesChanged = () => {
        if (refresh()) listener();
    };

    speech.addEventListener('voiceschanged', onVoicesChanged);
    return () => speech.removeEventListener('voiceschanged', onVoicesChanged);
};

/**
 * Says one sentence, once, because somebody asked for it.
 *
 * `cancel()` first, so a second tap replaces the first utterance rather than queueing behind it. A
 * board of nine cards tapped in a row would otherwise talk for a minute with no way to stop it,
 * which is the app having taken the floor — the thing D19 refuses.
 *
 * The voice is chosen explicitly rather than left to the browser's default for the tag, so
 * "a Norwegian voice exists" and "she hears Norwegian" are the same statement. Where none exists
 * this does nothing at all, and the control that would have called it is not drawn.
 *
 * @param text The sentence to say — {@link choreUtterance} on the board, and nothing composed here.
 * @param languageTag The BCP-47 tag to say it in, from `languageTagFor(locale)`.
 */
export const speak = (text: string, languageTag: string): void => {
    const speech = synthesis();
    const Utterance = globalThis.SpeechSynthesisUtterance;
    if (!speech || typeof Utterance !== 'function') return;

    const voice = voiceFor(getVoices(), languageTag);
    if (!voice) return;

    speech.cancel();

    const utterance = new Utterance(text);
    utterance.lang = languageTag;
    utterance.voice = voice;
    speech.speak(utterance);
};

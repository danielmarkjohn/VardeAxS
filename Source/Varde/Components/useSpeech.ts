import { useCallback, useSyncExternalStore } from 'react';

import { languageTagFor } from 'Strings';
import { useLocale } from 'Locales/useLocale';

import { getVoices, speak, subscribeToVoices, voiceFor } from './speech';

/** What {@link useSpeech} hands back. */
export interface UseSpeechResult {
    /**
     * Whether this device can say anything in the language currently being rendered.
     *
     * ⚠ The whole of the degraded path hangs off this. Norwegian voice availability differs by
     * platform and by browser, and a speaker control that produces silence is worse than no control
     * at all on a screen a seven-year-old is learning to trust — so a caller draws nothing when this
     * is false rather than drawing a control that fails politely.
     */
    canSpeak: boolean;
    /** Says one sentence, once, in the language currently being rendered. */
    speak: (text: string) => void;
}

/**
 * Subscribes a component to what this device can say out loud.
 *
 * `useSyncExternalStore` rather than an effect and some state, for the same reason `useLocale` uses
 * it: the voice list is module state that arrives asynchronously, and React has to be told it
 * changed in a way that stays correct when several components read it at once.
 *
 * ⚠ **Call it once, high enough to cover every consumer.** Not because two subscriptions would
 * disagree — they would not — but because the answer decides whether a control is drawn at all, and
 * a screen that asks per-card cannot then decide its own layout around the answer.
 *
 * @returns Whether speech is possible here, and the way to ask for it.
 */
export const useSpeech = (): UseSpeechResult => {
    const { locale } = useLocale();
    const voices = useSyncExternalStore(subscribeToVoices, getVoices, getVoices);
    const languageTag = languageTagFor(locale);

    const speakAloud = useCallback((text: string) => speak(text, languageTag), [languageTag]);

    return { canSpeak: voiceFor(voices, languageTag) !== undefined, speak: speakAloud };
};

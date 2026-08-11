/*
 * A stand-in for the platform's speech synthesis, because there is not one here.
 *
 * ⚠ jsdom implements no Web Speech API at all — no `speechSynthesis`, no `SpeechSynthesisUtterance`
 * — so a spec that merely called `speak()` and asserted nothing threw would be asserting that the
 * absence path works, which is the quiet case and the easiest thing in the world to pass.
 *
 * What this fake buys is the other direction: it **records what was asked for**, so a spec can
 * assert that speech was requested, with which sentence, in which language and in which voice. That
 * is the state the control is being built to produce, and an instrument that cannot report it
 * cannot be a control for it.
 */

/** One request to say something, as the fake recorded it. */
export interface SpokenRequest {
    /** The sentence handed to the platform. */
    text: string;
    /** The BCP-47 tag it was to be said in. */
    lang: string;
    /** The voice chosen for it, by the language it speaks. */
    voice: string | undefined;
}

/** The fake, and the handles a spec drives it with. */
export interface FakeSpeech {
    /** Everything `speak` asked for, oldest first. */
    readonly spoken: SpokenRequest[];
    /** How many times the queue was cleared. */
    readonly cancelled: () => number;
    /** Replaces the installed voice list and fires `voiceschanged`, as a browser does. */
    readonly announceVoices: (languages: readonly string[]) => void;
    /** Puts the globals back the way they were. */
    readonly uninstall: () => void;
}

interface GlobalsUnderTest {
    speechSynthesis?: unknown;
    SpeechSynthesisUtterance?: unknown;
}

/**
 * Installs a fake speech synthesis on `globalThis` for the length of one spec.
 *
 * @param languages The language tags of the voices the device starts with. Empty is the degraded
 * device: a real one, and the one the headless browser gate actually exercises.
 * @returns The fake.
 */
export const aDeviceWithVoices = (languages: readonly string[]): FakeSpeech => {
    const globals = globalThis as GlobalsUnderTest;
    const hadSynthesis = 'speechSynthesis' in globals;
    const hadUtterance = 'SpeechSynthesisUtterance' in globals;
    const previousSynthesis = globals.speechSynthesis;
    const previousUtterance = globals.SpeechSynthesisUtterance;

    const spoken: SpokenRequest[] = [];
    let cancelCount = 0;
    let installed = languages.map(lang => ({ lang, name: `voice-${lang}` }));
    const listeners = new Set<() => void>();

    class FakeUtterance {
        text: string;
        lang = '';
        voice: { lang: string } | undefined = undefined;

        constructor(text: string) {
            this.text = text;
        }
    }

    const synthesis = {
        getVoices: () => [...installed],
        cancel: () => {
            cancelCount += 1;
        },
        speak: (utterance: FakeUtterance) => {
            spoken.push({ text: utterance.text, lang: utterance.lang, voice: utterance.voice?.lang });
        },
        addEventListener: (_type: string, listener: () => void) => {
            listeners.add(listener);
        },
        removeEventListener: (_type: string, listener: () => void) => {
            listeners.delete(listener);
        },
    };

    globals.speechSynthesis = synthesis;
    globals.SpeechSynthesisUtterance = FakeUtterance;

    return {
        spoken,
        cancelled: () => cancelCount,
        announceVoices: (next: readonly string[]) => {
            installed = next.map(lang => ({ lang, name: `voice-${lang}` }));
            for (const listener of [...listeners]) listener();
        },
        uninstall: () => {
            if (hadSynthesis) globals.speechSynthesis = previousSynthesis;
            else delete globals.speechSynthesis;
            if (hadUtterance) globals.SpeechSynthesisUtterance = previousUtterance;
            else delete globals.SpeechSynthesisUtterance;
        },
    };
};

import { afterEach, describe, expect, it } from 'vitest';

import { getVoices, speak, voiceFor } from '../../speech';
import { aDeviceWithVoices, type FakeSpeech } from '../given/aDeviceWithVoices';

/*
 * The degraded path, and the one the idea record calls "the real engineering risk and not a detail":
 * Norwegian voice availability differs by platform and by browser. A speaker button that produces
 * silence is worse than no button on a screen a child is learning to trust, so the answer is that
 * the control is absent rather than broken.
 *
 * ⚠ On its own this file is not a control. It exercises the quiet case, which is the case that needs
 * no setup and passes against an implementation that can never speak at all. Its value comes
 * entirely from `and_the_device_has_a_norwegian_voice.ts` standing beside it.
 */
describe('when reading a card aloud and the device has no voice for the language', () => {
    let device: FakeSpeech;

    afterEach(() => device.uninstall());

    it('should offer no voice at all when the device has none', () => {
        device = aDeviceWithVoices([]);

        expect(voiceFor(getVoices(), 'nb-NO')).toBeUndefined();
    });

    it('should offer no voice when the device speaks only another language', () => {
        device = aDeviceWithVoices(['en-US', 'de-DE', 'fr-FR']);

        expect(voiceFor(getVoices(), 'nb-NO')).toBeUndefined();
    });

    it('should say nothing rather than let the platform choose a voice of its own', () => {
        // The failure this prevents is not silence — it is an English voice reading Norwegian words,
        // which is the outcome a browser reaches for when an utterance names a tag it cannot serve.
        device = aDeviceWithVoices(['en-US']);

        speak('Vaske bilen. Ikke gjort ennå. 35 erfaring, 15 kroner.', 'nb-NO');

        expect(device.spoken).toEqual([]);
    });

    it('should not even clear the queue, because nothing was going to be said', () => {
        device = aDeviceWithVoices(['en-US']);

        speak('Vaske bilen. Ikke gjort ennå. 35 erfaring, 15 kroner.', 'nb-NO');

        expect(device.cancelled()).toBe(0);
    });

    it('should still speak the language it does have', () => {
        // The same device is not mute — it is mute in one language. English is a language somebody
        // chooses from the toggle, and the control follows the language rather than the device.
        device = aDeviceWithVoices(['en-US']);

        speak('Vaske bilen. Not done yet. 35 experience, 15 kroner.', 'en');

        expect(device.spoken).toEqual([
            { text: 'Vaske bilen. Not done yet. 35 experience, 15 kroner.', lang: 'en', voice: 'en-US' },
        ]);
    });
});

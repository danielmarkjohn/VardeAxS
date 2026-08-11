import { afterEach, describe, expect, it } from 'vitest';

import { getVoices, speak, voiceFor } from '../../speech';
import { aDeviceWithVoices, type FakeSpeech } from '../given/aDeviceWithVoices';

/*
 * ⚠ **This is the positive control**, and it is the one that has to exist. The easy spec to write is
 * the quiet one — no voices, nothing happens — and it passes against an implementation that can
 * never speak at all. `general.md` records exactly that shape: an indicator whose healthy-house
 * control passed because a stuck `false` draws nothing.
 *
 * So this file proves the instrument can report the state the feature is built to produce: speech
 * REQUESTED, with the sentence the card says, in the language the app is in, in a voice that speaks
 * it. Anything asserted about the degraded path next door is only worth what this file is worth.
 */
describe('when reading a card aloud and the device has a norwegian voice', () => {
    let device: FakeSpeech;

    afterEach(() => device.uninstall());

    it('should say the sentence, in norwegian, in a norwegian voice', () => {
        device = aDeviceWithVoices(['en-US', 'nb-NO']);

        speak('Vaske bilen. Ikke gjort ennå. 35 erfaring, 15 kroner.', 'nb-NO');

        expect(device.spoken).toEqual([
            {
                text: 'Vaske bilen. Ikke gjort ennå. 35 erfaring, 15 kroner.',
                lang: 'nb-NO',
                voice: 'nb-NO',
            },
        ]);
    });

    it('should say it once per ask, and not once per voice on the device', () => {
        device = aDeviceWithVoices(['nb-NO', 'nn-NO', 'no-NO']);

        speak('Re senga. Ikke gjort ennå. 18 erfaring.', 'nb-NO');

        expect(device.spoken).toHaveLength(1);
    });

    it('should clear whatever was already talking before it starts', () => {
        // A board of nine cards tapped in a row would otherwise talk for a minute with no way to
        // stop it, which is the app having taken the floor rather than answering a question.
        device = aDeviceWithVoices(['nb-NO']);

        speak('Vaske bilen. Ikke gjort ennå. 35 erfaring, 15 kroner.', 'nb-NO');
        speak('Re senga. Ikke gjort ennå. 18 erfaring.', 'nb-NO');

        expect(device.cancelled()).toBe(2);
        expect(device.spoken.map(request => request.text)).toEqual([
            'Vaske bilen. Ikke gjort ennå. 35 erfaring, 15 kroner.',
            'Re senga. Ikke gjort ennå. 18 erfaring.',
        ]);
    });

    it('should hand the same device out as available to speak norwegian', () => {
        device = aDeviceWithVoices(['en-US', 'nb-NO']);

        expect(voiceFor(getVoices(), 'nb-NO')?.lang).toBe('nb-NO');
    });
});

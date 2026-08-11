import { afterEach, describe, expect, it } from 'vitest';

import { getVoices, subscribeToVoices, voiceFor } from '../../speech';
import { aDeviceWithVoices, type FakeSpeech } from '../given/aDeviceWithVoices';

/*
 * ⚠ **`getVoices()` is asynchronous on its first call in Chrome.** It answers `[]` and fires
 * `voiceschanged` when the list arrives. A component that asked the question once, synchronously,
 * would hide the read-aloud control on every first render and never look again — which is a
 * seven-year-old with a button that is not there, on a device that could have spoken perfectly well.
 *
 * That is the defect this file exists for, and it is invisible to every other spec here: each of
 * them installs a device whose voices are already loaded, which is the one condition under which
 * the naive implementation is indistinguishable from the correct one.
 */
describe('when the voices arrive late and the first look found nothing', () => {
    let device: FakeSpeech;

    afterEach(() => device.uninstall());

    it('should find nothing on the first look, as chrome does', () => {
        device = aDeviceWithVoices([]);

        expect(getVoices()).toEqual([]);
        expect(voiceFor(getVoices(), 'nb-NO')).toBeUndefined();
    });

    it('should tell a subscriber once the list arrives', () => {
        device = aDeviceWithVoices([]);
        let told = 0;
        const unsubscribe = subscribeToVoices(() => {
            told += 1;
        });

        device.announceVoices(['nb-NO']);

        expect(told).toBe(1);
        unsubscribe();
    });

    it('should be able to speak norwegian once the list has arrived', () => {
        device = aDeviceWithVoices([]);
        const unsubscribe = subscribeToVoices(() => {});

        device.announceVoices(['nb-NO']);

        expect(voiceFor(getVoices(), 'nb-NO')?.lang).toBe('nb-NO');
        unsubscribe();
    });

    it('should hand back the very same array while the list is unchanged', () => {
        // ⚠ Chrome returns a NEW array on every `getVoices()` call. Passing that straight through
        // would be a `useSyncExternalStore` snapshot that is never equal to itself, which React
        // answers with an infinite re-render rather than a warning anybody reads.
        device = aDeviceWithVoices(['nb-NO']);

        expect(getVoices()).toBe(getVoices());
    });

    it('should say nothing to a subscriber when the list has not actually changed', () => {
        device = aDeviceWithVoices(['nb-NO']);
        let told = 0;
        const unsubscribe = subscribeToVoices(() => {
            told += 1;
        });

        device.announceVoices(['nb-NO']);

        expect(told).toBe(0);
        unsubscribe();
    });

    it('should stop listening once the subscriber goes away', () => {
        device = aDeviceWithVoices([]);
        let told = 0;
        const unsubscribe = subscribeToVoices(() => {
            told += 1;
        });

        unsubscribe();
        device.announceVoices(['nb-NO']);

        expect(told).toBe(0);
    });
});

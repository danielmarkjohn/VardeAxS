import { describe, expect, it } from 'vitest';

import { presentationOf, sensorySettingRows } from '../../memberPresentationState';
import { preferences } from '../given/preferences';

/*
 * The generated query's `defaultValue` is `{}`, so the first render holds a record whose every field
 * is `undefined`. Answering that with a presentation would paint the app from a guess and never
 * correct it — and answering it with the DEFAULTS would be worse, because a member who had chosen
 * the low-stimulus palette would get one frame of full chroma on every wake, which is exactly the
 * frame she asked not to have.
 *
 * `celebration > 0` is the honest probe: the resolver never returns `CelebrationLevel.None`, so a
 * zero means "not answered" and never "this member chose nothing".
 */
describe('when reading how loud the app may be and the query has not answered yet', () => {
    it('should have no answer at all before anything arrives', () => {
        expect(presentationOf(undefined)).toBeUndefined();
    });

    it('should have no answer while the record is still the empty default', () => {
        expect(presentationOf(preferences({ celebration: 0 }))).toBeUndefined();
    });

    it('should refuse a celebration value nothing in the model can produce', () => {
        expect(presentationOf(preferences({ celebration: 99 }))).toBeUndefined();
    });

    it('should draw no sensory rows until there is something to draw them from', () => {
        expect(sensorySettingRows(preferences({ celebration: 0 }))).toEqual([]);
    });
});

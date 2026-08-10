import { describe, expect, it } from 'vitest';

import { Anchor } from '../../Anchor';
import { anchorKey } from '../../anchorState';

/*
 * `DefineValidator` refuses a routine with no anchor, so `none` should never reach a screen. It
 * answers with nothing anyway rather than a label: a routine that somehow arrives unanchored is
 * drawn with no anchor line, which says less than the truth but nothing untrue. The word "None"
 * over a child's morning would be worse than silence, and a lookup that threw would take the whole
 * day's screen with it.
 */
describe('when naming the event a routine hangs off and nothing was chosen', () => {
    it('should name the unset sentinel nothing at all', () => {
        expect(anchorKey(Anchor.none)).toBeUndefined();
    });

    it('should name a number nobody declared nothing at all', () => {
        expect(anchorKey(99)).toBeUndefined();
    });

    it('should not throw on a value from the future', () => {
        expect(() => anchorKey(7)).not.toThrow();
    });
});

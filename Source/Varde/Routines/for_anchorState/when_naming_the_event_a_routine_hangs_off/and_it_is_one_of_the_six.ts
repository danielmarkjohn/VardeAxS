import { describe, expect, it } from 'vitest';

import { Anchor } from '../../Anchor';
import { anchorKey, anchorsInDayOrder } from '../../anchorState';

describe('when naming the event a routine hangs off and it is one of the six', () => {
    it('should map every anchor to the key its strings are filed under', () => {
        expect(anchorsInDayOrder.map(anchor => anchorKey(anchor))).toEqual([
            'nårJegVåkner',
            'etterFrokost',
            'etterSkolen',
            'førMiddag',
            'etterMiddag',
            'førLeggetid',
        ]);
    });

    it('should list the anchors in the order the day happens', () => {
        expect(anchorsInDayOrder).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it('should hold exactly the six the household says out loud', () => {
        expect(anchorsInDayOrder).toHaveLength(6);
    });

    it('should keep the enum numbering as the sort order', () => {
        const sorted = [...anchorsInDayOrder].sort((first, second) => first - second);
        expect(sorted).toEqual([...anchorsInDayOrder]);
    });

    it('should name the one a morning starts with', () => {
        expect(anchorKey(Anchor.nårJegVåkner)).toBe('nårJegVåkner');
    });
});

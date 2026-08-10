import { describe, expect, it } from 'vitest';

import { draftKeyFor, draftScopeFor } from '../../formDrafts';

/*
 * ⚠ The first spec written for this feature, and deliberately.
 *
 * A draft restored to the wrong member is a far worse defect than a lost draft: the tablet in the
 * kitchen is shared, the primary user is seven, and Emily opening the chore form on Pappa's
 * half-typed sentence is the app showing her something that was not hers to read. Every other rule
 * in `formDrafts.ts` is a convenience; this one is the reason the module is allowed to exist.
 *
 * What it can prove: two members never share a key, and a member the app cannot name has no key at
 * all. What it cannot prove is that the call sites pass the *signed-in* member rather than some
 * other id they happen to hold — that is a reading of five `.tsx` files, and it is why every one of
 * them takes the id as a named `memberId` prop rather than reaching for one itself.
 */
describe('when deciding whose draft it is and two members share a tablet', () => {
    const pappa = 'a1f0c2e4-0000-4000-8000-000000000001';
    const emily = 'a1f0c2e4-0000-4000-8000-000000000002';

    it('should give two members two different keys for the same form', () => {
        expect(draftKeyFor('chores.define', pappa)).not.toBe(draftKeyFor('chores.define', emily));
    });

    it('should give one member two different keys for two forms', () => {
        expect(draftKeyFor('chores.define', pappa)).not.toBe(
            draftKeyFor('planning.addTask', pappa)
        );
    });

    it('should put the member in the key rather than only inside the draft', () => {
        expect(draftKeyFor('chores.define', pappa)).toContain(pappa);
    });

    it('should hand back no key at all when nobody is signed in', () => {
        expect(draftKeyFor('chores.define', undefined)).toBeUndefined();
        expect(draftKeyFor('chores.define', '')).toBeUndefined();
    });

    it('should treat the backend "nobody" sentinel as nobody rather than as a member', () => {
        // Otherwise every screen that has not yet resolved its member shares one key, which is the
        // wrong-member defect arriving through the door marked "no member".
        expect(draftKeyFor('chores.define', '00000000-0000-0000-0000-000000000000')).toBeUndefined();
    });

    it('should read two spellings of one id as one member', () => {
        expect(draftScopeFor(pappa.toUpperCase())).toBe(draftScopeFor(pappa));
    });

    it('should accept an id that is an object with a toString, as a Guid is', () => {
        expect(draftScopeFor({ toString: () => pappa })).toBe(pappa);
    });
});

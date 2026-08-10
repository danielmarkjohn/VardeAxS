import { describe, expect, it } from 'vitest';

import { draftFromStore, draftToStore } from '../../formDrafts';

/*
 * The second lock on the wrong-member rule.
 *
 * The key already separates two members, so this check can only fire when something has gone wrong
 * upstream — a key format somebody simplified, a value copied between browser profiles, a test
 * fixture written by hand. That is exactly why it is here: the failure it guards against is the one
 * nobody predicted, and the cost of being wrong is a seven-year-old reading her father's draft.
 */
describe('when reading a draft back and it was written by somebody else', () => {
    const pappa = 'a1f0c2e4-0000-4000-8000-000000000001';
    const emily = 'a1f0c2e4-0000-4000-8000-000000000002';
    const now = Date.parse('2026-08-10T18:00:00Z');

    const pappasDraft = JSON.stringify(
        draftToStore('chores.define', pappa, { title: 'Vaske bilen' }, now)
    );

    it('should hand the draft back to the member who wrote it', () => {
        expect(draftFromStore(pappasDraft, { form: 'chores.define', memberId: pappa, nowMs: now }))
            .toEqual({ title: 'Vaske bilen' });
    });

    it('should refuse it to anybody else, even under the right key', () => {
        expect(
            draftFromStore(pappasDraft, { form: 'chores.define', memberId: emily, nowMs: now })
        ).toBeUndefined();
    });

    it('should refuse it when nobody is signed in', () => {
        expect(
            draftFromStore(pappasDraft, { form: 'chores.define', memberId: undefined, nowMs: now })
        ).toBeUndefined();
    });

    it('should refuse a draft written for a different form', () => {
        expect(
            draftFromStore(pappasDraft, { form: 'planning.addTask', memberId: pappa, nowMs: now })
        ).toBeUndefined();
    });

    it('should still recognise the writer when the id is spelled in a different case', () => {
        const shouted = JSON.stringify(
            draftToStore('chores.define', pappa.toUpperCase(), { title: 'Vaske bilen' }, now)
        );
        expect(
            draftFromStore(shouted, { form: 'chores.define', memberId: pappa, nowMs: now })
        ).toEqual({ title: 'Vaske bilen' });
    });

    it('should write nothing down at all when there is no member to attribute it to', () => {
        expect(draftToStore('chores.define', undefined, { title: 'Vaske bilen' }, now))
            .toBeUndefined();
    });
});

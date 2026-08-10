import { describe, expect, it } from 'vitest';

import { draftFromStore, draftSchemaVersion, draftToStore } from '../../formDrafts';

/*
 * `localStorage` is shared with every other tab, extension and past version of this app, and it
 * survives a deploy. So the decoder's job is not to parse a draft — it is to refuse everything that
 * is not one, silently, in a form somebody is trying to fill in.
 */
describe('when reading a draft back and the text in storage is not ours', () => {
    const member = 'a1f0c2e4-0000-4000-8000-000000000001';
    const now = Date.parse('2026-08-10T18:00:00Z');
    const expected = { form: 'chores.define', memberId: member, nowMs: now } as const;

    it('should refuse nothing at all', () => {
        expect(draftFromStore(undefined, expected)).toBeUndefined();
        expect(draftFromStore('', expected)).toBeUndefined();
    });

    it('should refuse text that is not JSON, rather than throwing into the form', () => {
        expect(draftFromStore('{ half a', expected)).toBeUndefined();
        expect(draftFromStore('dark', expected)).toBeUndefined();
    });

    it('should refuse JSON that is not an object', () => {
        expect(draftFromStore('null', expected)).toBeUndefined();
        expect(draftFromStore('42', expected)).toBeUndefined();
        expect(draftFromStore('[]', expected)).toBeUndefined();
    });

    it('should refuse an envelope written by a different shape version', () => {
        const older = JSON.stringify({
            ...draftToStore('chores.define', member, { title: 'Vaske bilen' }, now),
            version: draftSchemaVersion - 1,
        });
        expect(draftFromStore(older, expected)).toBeUndefined();
    });

    it('should refuse an envelope with no usable timestamp', () => {
        const undated = JSON.stringify({
            ...draftToStore('chores.define', member, { title: 'Vaske bilen' }, now),
            savedAt: 'yesterday',
        });
        expect(draftFromStore(undated, expected)).toBeUndefined();
    });

    it('should refuse an envelope whose values are not an object', () => {
        const wrong = JSON.stringify({
            ...draftToStore('chores.define', member, { title: 'Vaske bilen' }, now),
            values: 'Vaske bilen',
        });
        expect(draftFromStore(wrong, expected)).toBeUndefined();
    });

    it('should drop a value that is not a primitive rather than refusing the whole draft', () => {
        // A shape change lands one build before the drafts written against the old one expire. The
        // half that still fits is worth more than the whole thing being thrown away.
        const mixed = JSON.stringify({
            ...draftToStore('chores.define', member, { title: 'Vaske bilen' }, now),
            values: { title: 'Vaske bilen', schedule: { monday: true } },
        });
        expect(draftFromStore(mixed, expected)).toEqual({ title: 'Vaske bilen' });
    });
});

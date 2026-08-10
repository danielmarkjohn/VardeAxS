import { afterEach, describe, expect, it } from 'vitest';

import { draftLifetimeMs } from '../../formDrafts';
import { clearFormDraft, readFormDraft, writeFormDraft } from '../../useFormDraft';

/*
 * The adapter, through the real `localStorage` jsdom gives the suite.
 *
 * `formDrafts.ts` is where the rules are proven; this file proves that the thin half actually
 * reaches storage with them intact — the round trip, and the one property that matters most on a
 * shared tablet, asserted through the same code path a browser takes rather than through the
 * decoder alone.
 *
 * ⚠ It cannot prove the *React* half: that a component reads at mount, writes on change, and
 * deletes on submit. That needs a rendered tree, which this suite has no renderer for. Those are
 * five call sites read by eye and unverified in a browser — see the record.
 */
describe('when keeping a draft through a sign-out and the next member signs in', () => {
    const pappa = 'a1f0c2e4-0000-4000-8000-000000000001';
    const emily = 'a1f0c2e4-0000-4000-8000-000000000002';

    // `isolate: false` in the vite config means every spec file shares one `localStorage`.
    afterEach(() => {
        clearFormDraft('chores.define', pappa);
        clearFormDraft('chores.define', emily);
    });

    it('should hand the draft back to the member who typed it', () => {
        writeFormDraft('chores.define', pappa, { title: 'Vaske bilen', reward: 25 });

        expect(readFormDraft('chores.define', pappa)).toEqual({
            title: 'Vaske bilen',
            reward: 25,
        });
    });

    it('should hand the next member in nothing at all', () => {
        writeFormDraft('chores.define', pappa, { title: 'Vaske bilen' });

        expect(readFormDraft('chores.define', emily)).toBeUndefined();
    });

    it('should hand nobody-in-particular nothing at all', () => {
        writeFormDraft('chores.define', pappa, { title: 'Vaske bilen' });

        expect(readFormDraft('chores.define', undefined)).toBeUndefined();
        expect(readFormDraft('chores.define', '00000000-0000-0000-0000-000000000000'))
            .toBeUndefined();
    });

    it('should write nothing when there is nobody to attribute it to', () => {
        writeFormDraft('chores.define', undefined, { title: 'Vaske bilen' });

        expect(readFormDraft('chores.define', pappa)).toBeUndefined();
        expect(readFormDraft('chores.define', emily)).toBeUndefined();
    });

    it('should forget it when it is deleted', () => {
        writeFormDraft('chores.define', pappa, { title: 'Vaske bilen' });
        clearFormDraft('chores.define', pappa);

        expect(readFormDraft('chores.define', pappa)).toBeUndefined();
    });

    it('should refuse one written yesterday, and take it out of storage on the way past', () => {
        const written = Date.parse('2026-08-10T18:00:00Z');
        writeFormDraft('chores.define', pappa, { title: 'Vaske bilen' }, written);

        const nextWeek = written + 7 * draftLifetimeMs;
        expect(readFormDraft('chores.define', pappa, undefined, nextWeek)).toBeUndefined();

        // Deleted rather than left to be re-read forever: nothing else ever cleans these up, and a
        // key that can never be restored is litter in a store shared with the theme and the locale.
        expect(readFormDraft('chores.define', pappa, undefined, written + 1)).toBeUndefined();
    });

    it('should never let a sign-in code reach storage, whatever the caller hands over', () => {
        // Asserted against the raw text rather than against what comes back out, because the read
        // filters as well — and a value that is in storage and merely unreadable is still in
        // storage, on a tablet on a kitchen wall.
        writeFormDraft('household.addMember', pappa, { name: 'Emily', pin: '1234' });
        const written = window.localStorage.getItem(
            `varde-draft:v1:${pappa}:household.addMember`
        );

        expect(written).toContain('Emily');
        expect(written).not.toContain('1234');
        expect(written).not.toContain('pin');

        clearFormDraft('household.addMember', pappa);
    });
});

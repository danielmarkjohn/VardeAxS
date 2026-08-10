import { describe, expect, it } from 'vitest';

import { dueToSend, emptyTaskDraft, noDueDate } from '../../addTaskState';

/*
 * ⚠ What this file can and cannot prove.
 *
 * It pins the half of the sticky-due-date defect that lives in a pure function: there is always a
 * day to assign, so no caller can be tempted into an `if (due)` that skips the assignment — which is
 * literally the line that made the second undated task inherit the first one's deadline.
 *
 * It does NOT prove that `AddTaskSheet` assigns it. That is component behaviour over a command
 * instance `useCommand` builds once and the board keeps mounted forever, and reaching it needs a
 * rendered tree and a stubbed Arc client, neither of which exists in this suite. Rebuilding the
 * sheet's assignment sequence here against a fake command would only assert that the copy in this
 * file is correct, and would stay green with the real sheet broken. The assignment is unconditional
 * in the sheet and `add.clear()` follows a successful save; neither of those two facts is under test
 * anywhere, and both are unverified in a browser.
 */
describe('when putting the draft on the wire and no day was chosen', () => {
    const justATitle = { ...emptyTaskDraft, title: 'Ring rørleggeren' };

    it('should send the day that was typed, whole', () => {
        expect(dueToSend({ ...justATitle, due: '2026-08-12' })).toBe('2026-08-12');
    });

    it('should send the unset sentinel rather than nothing when the box was left empty', () => {
        expect(dueToSend(justATitle)).toBe(noDueDate);
    });

    it('should treat a half-typed day as no day rather than as a deadline', () => {
        expect(dueToSend({ ...justATitle, due: '2026-08' })).toBe(noDueDate);
        expect(dueToSend({ ...justATitle, due: '2026' })).toBe(noDueDate);
    });

    it('should never leave the caller with nothing to assign', () => {
        expect(dueToSend(justATitle)).not.toBeUndefined();
        expect(dueToSend({ ...justATitle, due: 'not a date' })).not.toBeUndefined();
    });
});

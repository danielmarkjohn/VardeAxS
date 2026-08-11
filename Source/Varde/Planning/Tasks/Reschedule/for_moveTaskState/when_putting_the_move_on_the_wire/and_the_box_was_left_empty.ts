import { describe, expect, it } from 'vitest';

import { dayToSend, hasMoved, noDueDate, willClearTheDay } from '../../moveTaskState';

/*
 * ⚠ **An empty box is an answer here, and it is the answer the whole slice exists for.**
 *
 * A task whose date can only be changed to another date can only ever be postponed, and a board of
 * postponed things is the debt ledger this slice removes. So clearing the box has to reach the
 * server as `DueDate.NotSet` — a real value the backend already names for an undated task — rather
 * than as a missing field the browser refuses to send.
 *
 * These also pin the shape that has already cost this project a defect once: there is always a day
 * to assign, so no caller can be tempted into an `if (day)` that skips the assignment. `useCommand`
 * builds the command instance once and the board keeps it mounted forever, so a property left
 * unassigned still holds whatever the previous save put there.
 */
describe('when putting the move on the wire and the box was left empty', () => {
    it('should send the day that was typed, whole', () => {
        expect(dayToSend('2026-03-24')).toBe('2026-03-24');
    });

    it('should send the unset sentinel rather than nothing when the box was cleared', () => {
        expect(dayToSend('')).toBe(noDueDate);
    });

    it('should treat a half-typed day as no day rather than as a deadline', () => {
        expect(dayToSend('2026-03')).toBe(noDueDate);
        expect(dayToSend('2026')).toBe(noDueDate);
    });

    it('should never leave the caller with nothing to assign', () => {
        expect(dayToSend('')).not.toBeUndefined();
        expect(dayToSend('not a date')).not.toBeUndefined();
    });

    it('should count clearing a dated task as a move', () => {
        expect(hasMoved('', '2026-03-20')).toBe(true);
    });

    it('should not count clearing a task that never had a day as a move', () => {
        expect(hasMoved('', '')).toBe(false);
    });

    it('should not count retyping the same day as a move', () => {
        expect(hasMoved('2026-03-20', '2026-03-20')).toBe(false);
    });

    it('should count a different day as a move, in either direction', () => {
        expect(hasMoved('2026-03-24', '2026-03-20')).toBe(true);
        expect(hasMoved('2026-03-18', '2026-03-20')).toBe(true);
    });

    it('should say when saving would leave the task with no day at all', () => {
        expect(willClearTheDay('')).toBe(true);
        expect(willClearTheDay('2026-03')).toBe(true);
        expect(willClearTheDay('2026-03-24')).toBe(false);
    });
});
